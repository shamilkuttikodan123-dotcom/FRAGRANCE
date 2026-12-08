
from django.core.management.base import BaseCommand
from django.conf import settings
from django.db import transaction
from django.utils import timezone

from decimal import Decimal

import razorpay

from user_side.checkout.models import Order
from user_side.cart.models import Cart, CartItem
from admin_side.products.models import Product, ProductSize


class Command(BaseCommand):

    help = (
        "Check expired Razorpay orders, confirm payments "
        "and safely release reserved stock."
    )

    def handle(self, *args, **options):

        now = timezone.now()

        expired_order_ids = list(
            Order.objects.filter(
                payment_method="RAZORPAY",
                payment_status__in=["Pending", "Failed"],
                reservation_status=Order.ReservationStatus.RESERVED,
                payment_expires_at__lte=now,
            )
            .exclude(razorpay_order_id__isnull=True)
            .exclude(razorpay_order_id="")
            .values_list("id", flat=True)
        )

        self.stdout.write(
            f"Found {len(expired_order_ids)} expired Razorpay orders."
        )

        client = razorpay.Client(
            auth=(
                settings.RAZORPAY_KEY_ID,
                settings.RAZORPAY_KEY_SECRET,
            )
        )

        for order_id in expired_order_ids:

            try:
                self.process_order(client, order_id)

            except Exception as error:

                self.stdout.write(
                    self.style.ERROR(
                        f"Order {order_id}: {error}"
                    )
                )

        self.stdout.write(
            self.style.SUCCESS("Expiry check completed.")
        )

    def process_order(self, client, order_id):

        # Lock the order before checking Razorpay.
        # This prevents the verification API and expiry command
        # from changing the same order simultaneously.

        with transaction.atomic():

            order = (
                Order.objects
                .select_for_update()
                .filter(
                    id=order_id,
                    payment_method="RAZORPAY",
                    payment_status__in=["Pending", "Failed"],
                    reservation_status=Order.ReservationStatus.RESERVED,
                )
                .first()
            )

            if not order:
                return

            if not order.razorpay_order_id:
                return

            if (
                not order.payment_expires_at
                or order.payment_expires_at > timezone.now()
            ):
                return

            # Fetch Razorpay order and its payments.
            # If Razorpay API fails, transaction rolls back
            # and stock remains reserved.

            razorpay_order = client.order.fetch(
                order.razorpay_order_id
            )

            response = client.order.payments(
                order.razorpay_order_id
            )

            payments = response.get("items", [])

            expected_amount = int(
                order.total_amount * Decimal("100")
            )

            # Validate Razorpay order amount and currency.

            if (
                razorpay_order.get("amount") != expected_amount
                or razorpay_order.get("currency") != "INR"
            ):

                self.stdout.write(
                    self.style.ERROR(
                        f"Order {order_id}: Razorpay order "
                        "amount or currency mismatch."
                    )
                )
                return

            # Find captured payments.

            captured_payments = [
                payment for payment in payments
                if payment.get("status") == "captured"
            ]

            # If captured payment exists, mark payment successful.

            if captured_payments:

                payment = captured_payments[0]

                if (
                    payment.get("order_id")
                    != order.razorpay_order_id
                ):
                    self.stdout.write(
                        self.style.ERROR(
                            f"Order {order_id}: Payment order ID mismatch."
                        )
                    )
                    return

                if (
                    payment.get("amount") != expected_amount
                    or payment.get("currency") != "INR"
                ):
                    self.stdout.write(
                        self.style.ERROR(
                            f"Order {order_id}: Payment amount mismatch."
                        )
                    )
                    return

                self.mark_payment_successful(
                    order,
                    payment.get("id")
                )

                return

            # Authorized payments must not release stock.

            authorized_payments = [
                payment for payment in payments
                if payment.get("status") == "authorized"
            ]

            if authorized_payments:

                self.stdout.write(
                    self.style.WARNING(
                        f"Order {order_id}: Payment authorized. "
                        "Stock remains reserved."
                    )
                )
                return

            # No payment records: keep stock reserved.
            # Do not assume that payment failed.


            # No payment records found.
            # Check Razorpay order status before releasing stock.

            if not payments:

                gateway_status = razorpay_order.get("status")

                # Razorpay order is still "created":
                # No payment attempt was made.
                # Expiry time has already passed, so release stock.

                if gateway_status == "created":

                    self.stdout.write(
                        self.style.WARNING(
                            f"Order {order_id}: No payment attempts found. "
                            "Releasing stock and cancelling order."
                        )
                    )

                    self.release_order_stock(order)
                    return

                # For attempted, paid, or unknown states,
                # do not release stock without confirmation.

                self.stdout.write(
                    self.style.WARNING(
                        f"Order {order_id}: No payment records, "
                        f"but Razorpay order status is '{gateway_status}'. "
                        "Stock remains reserved for safety."
                    )
                )

                return


            # Release stock only if every payment has failed.

            if not all(
                payment.get("status") == "failed"
                for payment in payments
            ):

                self.stdout.write(
                    self.style.WARNING(
                        f"Order {order_id}: Payment is not in "
                        "a final failed state. Stock remains reserved."
                    )
                )
                return

            self.release_order_stock(order)

    def mark_payment_successful(self, order, payment_id):

        if not payment_id:
            return

        if (
            order.payment_status == "Paid"
            and order.reservation_status
            == Order.ReservationStatus.COMMITTED
        ):
            return

        if (
            order.reservation_status
            != Order.ReservationStatus.RESERVED
        ):

            self.stdout.write(
                self.style.ERROR(
                    f"Order {order.id}: Payment captured after "
                    "stock reservation was released. "
                    "Manual refund review required."
                )
            )
            return

        order.payment_status = "Paid"
        order.razorpay_payment_id = payment_id

        order.reservation_status = (
            Order.ReservationStatus.COMMITTED
        )

        order.save(
            update_fields=[
                "payment_status",
                "razorpay_payment_id",
                "reservation_status",
                "updated_at",
            ]
        )

        order.items.exclude(
            status="Cancelled"
        ).update(
            payment_status="Paid"
        )

        # Remove purchased quantities from cart.

        cart = (
            Cart.objects
            .select_for_update()
            .filter(user=order.user)
            .first()
        )

        if cart:

            order_items = order.items.all()

            for item in order_items:

                if not item.product_id or not item.product_size_id:
                    continue

                cart_item = (
                    CartItem.objects
                    .select_for_update()
                    .filter(
                        cart=cart,
                        product_id=item.product_id,
                        product_size_id=item.product_size_id,
                    )
                    .first()
                )

                if not cart_item:
                    continue

                remaining_quantity = (
                    cart_item.quantity - item.quantity
                )

                if remaining_quantity <= 0:
                    cart_item.delete()

                else:
                    cart_item.quantity = remaining_quantity
                    cart_item.save(
                        update_fields=["quantity"]
                    )

        self.stdout.write(
            self.style.SUCCESS(
                f"Order {order.id}: Payment confirmed successfully."
            )
        )

    def release_order_stock(self, order):

        if order.payment_status not in ["Pending", "Failed"]:
            return

        if (
            order.reservation_status
            != Order.ReservationStatus.RESERVED
        ):
            return

        if (
            not order.payment_expires_at
            or order.payment_expires_at > timezone.now()
        ):
            return

        order_items = list(
            order.items.select_related(
                "product",
                "product_size",
            )
        )

        # Lock all relevant products and sizes in a consistent order.

        product_ids = sorted({
            item.product_id
            for item in order_items
            if item.product_id
        })

        size_ids = sorted({
            item.product_size_id
            for item in order_items
            if item.product_size_id
        })

        products = {
            product.id: product
            for product in Product.objects.select_for_update()
            .filter(id__in=product_ids)
            .order_by("id")
        }

        sizes = {
            size.id: size
            for size in ProductSize.objects.select_for_update()
            .filter(id__in=size_ids)
            .order_by("id")
        }

        # Restore stock.

        for item in order_items:

            product = products.get(item.product_id)
            product_size = sizes.get(item.product_size_id)

            if not product or not product_size:

                raise ValueError(
                    f"Order {order.id}: Product or product size "
                    "is missing. Stock restoration stopped."
                )

            if product_size.product_id != product.id:

                raise ValueError(
                    f"Order {order.id}: Product-size relationship mismatch."
                )

            product_size.stock_quantity += item.quantity

            product_size.save(
                update_fields=["stock_quantity"]
            )

            product.product_total_quantity += item.quantity

            product.status = (
                "In Stock"
                if product.product_total_quantity > 0
                else "Out of Stock"
            )

            product.save(
                update_fields=[
                    "product_total_quantity",
                    "status",
                ]
            )

        # Mark reservation released only after stock restoration.

        order.reservation_status = (
            Order.ReservationStatus.RELEASED
        )

        order.payment_status = "Failed"
        order.order_status = "Cancelled"

        order.save(
            update_fields=[
                "reservation_status",
                "payment_status",
                "order_status",
                "updated_at",
            ]
        )

        order.items.update(
            status="Cancelled",
            payment_status="Failed",
        )

        self.stdout.write(
            self.style.SUCCESS(
                f"Order {order.id}: Stock released and order cancelled."
            )
        )
