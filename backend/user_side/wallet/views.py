
import uuid
import logging

from decimal import Decimal
from collections import defaultdict

from django.db import transaction, IntegrityError
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, serializers
from rest_framework.pagination import PageNumberPagination

from user_side.checkout.models import (
    Order,
    OrderAddress,
    OrderItem,
    OrderStatusHistory,
    Wallet,
    WalletTransaction,
)

from user_side.checkout.serializers import PlaceOrderSerializer
from user_side.checkout.product_service import update_primary_variant_after_stock_change
from user_side.cart.models import Cart
from user_side.Address_book.models import Address

from admin_side.products.models import Product, ProductSize

from user_side.authentication.permission import IsCustomUser


logger = logging.getLogger(__name__)


class WalletTransactionPagination(PageNumberPagination):

    page_size = 5
    page_size_query_param = 'page_size'
    max_page_size = 50
from user_side.checkout.coupons_utils import (
    consume_coupon_for_order,
    allocate_coupon_discount,
    CouponError
)
# --------------------------------------------------
# COMMON RESPONSE FOR ALREADY COMPLETED WALLET ORDER
# --------------------------------------------------

def get_existing_wallet_order_response(order):

    wallet_transaction = WalletTransaction.objects.filter(
        related_order=order,
        transaction_type=WalletTransaction.TransactionType.DEBIT,
        reason=WalletTransaction.TransactionReason.ORDER_PAYMENT,
        status=WalletTransaction.TransactionStatus.SUCCESS
    ).first()

    if not wallet_transaction:
        return None

    return Response(
        {
            'success': True,
            'message': 'Wallet order already paid.',
            'data': {
                'order_id': order.id,
                'order_number': order.order_number,
                'order_status': order.order_status,
                'payment_method': order.payment_method,
                'payment_status': order.payment_status,
                'total_amount': str(order.total_amount),
                'transaction_reference': str(
                    wallet_transaction.reference
                )
            }
        },
        status=status.HTTP_200_OK
    )


# --------------------------------------------------
# WALLET DETAILS API
# --------------------------------------------------

class WalletDetailsAPIView(APIView):

    permission_classes = [IsCustomUser]

    def get(self, request):

        try:

            wallet, created = Wallet.objects.get_or_create(
                user=request.user
            )

            return Response(
                {
                    'success': True,
                    'message': 'Wallet details fetched successfully.',
                    'data': {
                        'balance': str(wallet.balance),
                        'is_active': wallet.is_active,
                        'currency': 'INR'
                    }
                },
                status=status.HTTP_200_OK
            )

        except Exception:

            logger.exception(
                'Wallet details error for user %s',
                request.user.id
            )

            return Response(
                {
                    'success': False,
                    'message': 'Unable to fetch wallet details.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# --------------------------------------------------
# WALLET PAYMENT API
# --------------------------------------------------

class WalletPayAPIView(APIView):

    permission_classes = [IsCustomUser]

    def post(self, request):

        # ------------------------------------------
        # 1. Validate Idempotency Key
        # ------------------------------------------

        raw_key = request.headers.get('Idempotency-Key')

        if not raw_key:

            return Response(
                {
                    'success': False,
                    'message': 'Idempotency-Key header is required.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        try:

            idempotency_key = uuid.UUID(raw_key)

        except (ValueError, TypeError, AttributeError):

            return Response(
                {
                    'success': False,
                    'message': 'Idempotency-Key must be a valid UUID.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # ------------------------------------------
        # 2. Check Existing Order BEFORE Cart Validation
        # ------------------------------------------

        existing_order = Order.objects.filter(
            user=request.user,
            idempotency_key=idempotency_key
        ).first()

        if existing_order:

            if existing_order.payment_method != 'WALLET':

                return Response(
                    {
                        'success': False,
                        'message': (
                            'This idempotency key was used '
                            'for another payment method.'
                        )
                    },
                    status=status.HTTP_409_CONFLICT
                )

            existing_response = get_existing_wallet_order_response(
                existing_order
            )

            if existing_response:
                return existing_response

            return Response(
                {
                    'success': False,
                    'message': (
                        'An order already exists for this '
                        'idempotency key.'
                    )
                },
                status=status.HTTP_409_CONFLICT
            )

        # ------------------------------------------
        # 3. Validate Address and Payment Method
        # ------------------------------------------

        serializer = PlaceOrderSerializer(
            data={
                **request.data,
                'payment_method': 'WALLET'
            },
            context={
                'request': request
            }
        )

        serializer.is_valid(
            raise_exception=True
        )

        validated_data = serializer.validated_data

        address_id = validated_data.get('address_id')

        shipping_address_data = validated_data.get(
            'shipping_address'
        )

        # ------------------------------------------
        # 4. Start Atomic Transaction
        # ------------------------------------------

        try:

            with transaction.atomic():

                # ----------------------------------
                # 5. Recheck Idempotency
                # ----------------------------------

                existing_order = Order.objects.filter(
                    user=request.user,
                    idempotency_key=idempotency_key
                ).first()

                if existing_order:

                    if existing_order.payment_method != 'WALLET':

                        return Response(
                            {
                                'success': False,
                                'message': (
                                    'Idempotency key belongs '
                                    'to another payment method.'
                                )
                            },
                            status=status.HTTP_409_CONFLICT
                        )

                    existing_response = (
                        get_existing_wallet_order_response(
                            existing_order
                        )
                    )

                    if existing_response:
                        return existing_response

                    return Response(
                        {
                            'success': False,
                            'message': 'Order already exists.'
                        },
                        status=status.HTTP_409_CONFLICT
                    )

                # ----------------------------------
                # 6. Lock Wallet
                # ----------------------------------

                wallet, created = Wallet.objects.get_or_create(
                    user=request.user
                )

                wallet = Wallet.objects.select_for_update().get(
                    id=wallet.id
                )

                if not wallet.is_active:

                    raise serializers.ValidationError({
                        'wallet': 'Your wallet is inactive.'
                    })

                # ----------------------------------
                # 7. Lock Cart
                # ----------------------------------

                cart = Cart.objects.select_for_update().filter(
                    user=request.user
                ).first()

                if not cart:

                    raise serializers.ValidationError({
                        'cart': 'Your cart is empty.'
                    })

                cart_items = list(
                    cart.items.select_for_update(
                        of=('self',)
                    ).select_related(
                        'product',
                        'product_size',
                        'product__category'
                    )
                )

                if not cart_items:

                    raise serializers.ValidationError({
                        'cart': 'Your cart is empty.'
                    })

                # ----------------------------------
                # 8. Lock Products and Sizes
                # ----------------------------------

                product_ids = {
                    item.product_id
                    for item in cart_items
                    if item.product_id is not None
                }

                size_ids = {
                    item.product_size_id
                    for item in cart_items
                    if item.product_size_id is not None
                }

                locked_products = (
                    Product.objects.select_for_update()
                    .filter(id__in=product_ids)
                    .order_by('id')
                    .in_bulk()
                )

                locked_sizes = (
                    ProductSize.objects.select_for_update()
                    .filter(id__in=size_ids)
                    .order_by('id')
                    .in_bulk()
                )

                # ----------------------------------
                # 9. Validate Cart Items
                # ----------------------------------

                stock_errors = []

                size_deductions = defaultdict(int)

                product_deductions = defaultdict(int)

                for item in cart_items:

                    product = locked_products.get(
                        item.product_id
                    )

                    product_size = locked_sizes.get(
                        item.product_size_id
                    )

                    if not product or not product_size:

                        stock_errors.append({
                            'product_id': item.product_id,
                            'message': (
                                'Product or selected size '
                                'is unavailable.'
                            )
                        })

                        continue

                    if product_size.product_id != product.id:

                        stock_errors.append({
                            'product_id': product.id,
                            'message': 'Invalid product size.'
                        })

                        continue

                    if not product.is_active:

                        stock_errors.append({
                            'product_id': product.id,
                            'message': 'Product is unavailable.'
                        })

                        continue

                    if (
                        not product.category
                        or product.category.status != 'Active'
                    ):

                        stock_errors.append({
                            'product_id': product.id,
                            'message': 'Product category is unavailable.'
                        })

                        continue

                    if not product_size.is_active:

                        stock_errors.append({
                            'product_id': product.id,
                            'message': 'Selected size is unavailable.'
                        })

                        continue

                    if item.quantity <= 0:

                        stock_errors.append({
                            'product_id': product.id,
                            'message': 'Invalid quantity.'
                        })

                        continue

                    size_deductions[product_size.id] += (
                        item.quantity
                    )

                    product_deductions[product.id] += (
                        item.quantity
                    )

                # ----------------------------------
                # 10. Validate Combined Stock
                # ----------------------------------

                for size_id, quantity in size_deductions.items():

                    product_size = locked_sizes[size_id]

                    if quantity > product_size.stock_quantity:

                        stock_errors.append({
                            'product_id': product_size.product_id,
                            'message': (
                                f'Insufficient stock for '
                                f'{product_size.size}.'
                            )
                        })

                for product_id, quantity in product_deductions.items():

                    product = locked_products[product_id]

                    if quantity > product.product_total_quantity:

                        stock_errors.append({
                            'product_id': product.id,
                            'message': (
                                f'Insufficient stock for '
                                f'{product.product_name}.'
                            )
                        })

                    if (
                        product.max_purchase_quantity is not None
                        and quantity > product.max_purchase_quantity
                    ):

                        stock_errors.append({
                            'product_id': product.id,
                            'message': (
                                f'Maximum purchase quantity for '
                                f'{product.product_name} is '
                                f'{product.max_purchase_quantity}.'
                            )
                        })

                if stock_errors:

                    raise serializers.ValidationError({
                        'stock_errors': stock_errors
                    })

                # ----------------------------------
                # 11. Prepare Address Snapshot
                # ----------------------------------

                if shipping_address_data:

                    address_data = {
                        'full_name': shipping_address_data['full_name'],
                        'address_nickname': (
                            shipping_address_data.get(
                                'address_nickname', ''
                            )
                        ),
                        'phone': shipping_address_data['phone_number'],
                        'street_address': shipping_address_data['street_address'],
                        'city': shipping_address_data['city'],
                        'postal_code': shipping_address_data['postal_code'],
                        'country': shipping_address_data.get(
                            'country', 'India'
                        )
                    }

                else:

                    address = Address.objects.select_for_update().filter(
                        id=address_id,
                        user=request.user
                    ).first()

                    if not address:

                        raise serializers.ValidationError({
                            'address_id': 'Invalid delivery address.'
                        })

                    address_data = {
                        'full_name': address.full_name,
                        'address_nickname': address.address_nickname,
                        'phone': address.phone_number,
                        'street_address': address.street_address,
                        'city': address.city,
                        'postal_code': address.postal_code,
                        'country': address.country
                    }

                # ----------------------------------
                # 12. Calculate Order Amount
                # ----------------------------------

                subtotal_amount = Decimal('0.00')
                discount_amount = Decimal('0.00')
                order_items_data = []

                for item in cart_items:

                    product = locked_products[item.product_id]
                    product_size = locked_sizes[item.product_size_id]

                    original_price = product_size.price.quantize(
                        Decimal('0.01')
                    )

                    unit_price = original_price

                    discount_percentage = product.discount_percentage

                    discount = (
                        original_price * discount_percentage
                    ) / Decimal('100')

                    unit_price = (
                        original_price - discount
                    ).quantize(Decimal('0.01'))

                    item_subtotal = (
                        original_price * item.quantity
                    ).quantize(Decimal('0.01'))

                    item_discount = (
                        (original_price - unit_price)
                        * item.quantity
                    ).quantize(Decimal('0.01'))

                    item_total = (
                        unit_price * item.quantity
                    ).quantize(Decimal('0.01'))

                    subtotal_amount += item_subtotal
                    discount_amount += item_discount

                    order_items_data.append({
                        'product': product,
                        'product_size': product_size,
                        'product_name': product.product_name,
                        'product_size_value': product_size.size,
                        'quantity': item.quantity,
                        'original_unit_price': original_price,
                        'unit_price': unit_price,
                        'subtotal': item_total
                    })

                subtotal_amount = subtotal_amount.quantize(
                    Decimal('0.01')
                )

                discount_amount = discount_amount.quantize(
                    Decimal('0.01')
                )

                shipping_fee = Decimal('0.00')

                # Amount after product offer, before coupon
                eligible_amount = (
                    subtotal_amount - discount_amount
                ).quantize(Decimal('0.01'))

                if eligible_amount <= 0:

                    raise serializers.ValidationError({
                        'total_amount': 'Invalid order amount.'
                    })

                # Temporary amount.
                # Coupon discount will be applied after Order creation.
                total_amount = (
                    eligible_amount + shipping_fee
                ).quantize(Decimal('0.01'))

                # ----------------------------------
                # 14. Create Order
                # ----------------------------------


                order = Order.objects.create(
                    user=request.user,
                    idempotency_key=idempotency_key,
                    subtotal_amount=subtotal_amount,
                    shipping_fee=shipping_fee,
                    discount_amount=discount_amount,

                    # Updated after coupon calculation
                    wallet_deduction=Decimal('0.00'),
                    total_amount=total_amount,

                    payment_method='WALLET',
                    payment_status='Paid',
                    order_status='Pending',
                    reservation_status=(
                        Order.ReservationStatus.COMMITTED
                    )
                )

                # ------------------------------------------
                # 15. Consume Coupon
                # ------------------------------------------

                try:

                    coupon_discount = consume_coupon_for_order(
                        user=request.user,
                        eligible_amount=eligible_amount,
                        order=order
                    )
                    coupon_allocations = allocate_coupon_discount(
                            order_items_data,
                            coupon_discount
                        )

                except CouponError as exc:

                    raise serializers.ValidationError({
                        'coupon': str(exc)
                    })

                # ------------------------------------------
                # 16. Calculate Final Amount
                # ------------------------------------------

                total_amount = (
                    eligible_amount
                    - coupon_discount
                    + shipping_fee
                ).quantize(Decimal('0.01'))

                if total_amount <= 0:

                    raise serializers.ValidationError({
                        'total_amount': 'Invalid order amount.'
                    })

                # Wallet pays the final amount
                order.total_amount = total_amount
                order.wallet_deduction = total_amount

                order.save(
                    update_fields=[
                        'total_amount',
                        'wallet_deduction'
                    ]
                )

                # ------------------------------------------
                # 17. Check Wallet Balance
                # ------------------------------------------

                if wallet.balance < total_amount:

                    shortfall = (
                        total_amount - wallet.balance
                    ).quantize(Decimal('0.01'))

                    raise serializers.ValidationError({
                        'wallet': {
                            'message': 'Insufficient wallet balance.',
                            'wallet_balance': str(wallet.balance),
                            'required_amount': str(total_amount),
                            'shortfall': str(shortfall)
                        }
                    })

                # ----------------------------------
                # 15. Create Address Snapshot
                # ----------------------------------

                OrderAddress.objects.create(
                    order=order,
                    full_name=address_data['full_name'],
                    address_nickname=address_data['address_nickname'],
                    phone=address_data['phone'],
                    street_address=address_data['street_address'],
                    city=address_data['city'],
                    postal_code=address_data['postal_code'],
                    country=address_data['country']
                )

                # ----------------------------------
                # 16. Create Order Items
                # ----------------------------------
                for index, item_data in enumerate(order_items_data):

                    order_item = OrderItem.objects.create(
                        order=order,
                        product=item_data['product'],
                        product_size=item_data['product_size'],
                        product_name=item_data['product_name'],
                        product_size_value=item_data['product_size_value'],
                        quantity=item_data['quantity'],
                        original_unit_price=item_data['original_unit_price'],
                        unit_price=item_data['unit_price'],
                        subtotal=item_data['subtotal'],
                        coupon_discount_amount=coupon_allocations[index],
                        status='Pending',
                        payment_status='Paid'
                    )

                    OrderStatusHistory.objects.create(
                        order_item=order_item,
                        status='Pending',
                        notes=(
                            'Order placed successfully '
                            'using wallet payment.'
                        )
                    )
                # ----------------------------------
                # 17. Debit Wallet
                # ----------------------------------

                wallet.balance = (
                    wallet.balance - total_amount
                ).quantize(Decimal('0.01'))

                wallet.save(
                    update_fields=[
                        'balance',
                        'updated_at'
                    ]
                )

                # ----------------------------------
                # 18. Create Wallet Transaction
                # ----------------------------------

                wallet_transaction = WalletTransaction.objects.create(
                    wallet=wallet,
                    transaction_type=(
                        WalletTransaction.TransactionType.DEBIT
                    ),
                    reason=(
                        WalletTransaction.TransactionReason.ORDER_PAYMENT
                    ),
                    status=(
                        WalletTransaction.TransactionStatus.SUCCESS
                    ),
                    idempotency_key=idempotency_key,
                    related_order=order,
                    amount=total_amount,
                    description=(
                        f'Wallet payment for order '
                        f'{order.order_number}.'
                    )
                )

                

                # ----------------------------------
                # 19. Reduce Product Size Stock
                # ----------------------------------

                for size_id, quantity in size_deductions.items():

                    product_size = locked_sizes[size_id]

                    product_size.stock_quantity -= quantity

                    product_size.save(
                        update_fields=['stock_quantity']
                    )

                # ----------------------------------
                # 20. Update Primary Variant
                # ----------------------------------

                for product_id in product_deductions:

                    product = locked_products[product_id]

                    update_primary_variant_after_stock_change(
                        product
                    )

                # ----------------------------------
                # 20. Reduce Total Product Stock
                # ----------------------------------

                for product_id, quantity in product_deductions.items():

                    product = locked_products[product_id]

                    product.product_total_quantity -= quantity

                    product.status = (
                        'Out of Stock'
                        if product.product_total_quantity <= 0
                        else 'In Stock'
                    )

                    product.save(
                        update_fields=[
                            'product_total_quantity',
                            'status'
                        ]
                    )

                # ----------------------------------
                # 21. Clear Cart
                # ----------------------------------

                cart.items.all().delete()

                # ----------------------------------
                # 22. Success Response
                # ----------------------------------

                return Response(
                    {
                        'success': True,
                        'message': (
                            'Order placed and paid successfully '
                            'using wallet.'
                        ),
                        'data': {
                            'order_id': order.id,
                            'order_number': order.order_number,
                            'order_status': order.order_status,
                            'payment_method': order.payment_method,
                            'payment_status': order.payment_status,
                            'subtotal_amount': str(
                                order.subtotal_amount
                            ),
                            'discount_amount': str(
                                order.discount_amount
                            ),
                            'shipping_fee': str(
                                order.shipping_fee
                            ),
                            'wallet_deduction': str(
                                order.wallet_deduction
                            ),
                            'coupon_code': (
                                order.coupon.coupon_code
                                if order.coupon else None
                            ),
                            'coupon_discount_amount': str(
                                order.coupon_discount_amount
                            ),
                            'total_amount': str(order.total_amount),
                            'wallet_balance': str(wallet.balance),
                            'transaction_reference': str(
                                wallet_transaction.reference
                            ),
                            'created_at': order.created_at
                        }
                    },
                    status=status.HTTP_201_CREATED
                )

        except serializers.ValidationError:
            raise

        except IntegrityError:

            logger.exception(
                'Wallet order integrity error for user %s',
                request.user.id
            )

            return Response(
                {
                    'success': False,
                    'message': (
                        'This checkout request may already '
                        'have been processed. Check your orders.'
                    )
                },
                status=status.HTTP_409_CONFLICT
            )

        except Exception:

            logger.exception(
                'Wallet payment failed for user %s',
                request.user.id
            )

            return Response(
                {
                    'success': False,
                    'message': 'Unable to complete wallet payment.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


# --------------------------------------------------
# WALLET TRANSACTION HISTORY API
# --------------------------------------------------

class WalletTransactionHistoryAPIView(APIView):

    permission_classes = [IsCustomUser]

    def get(self, request):

        try:

            wallet = Wallet.objects.filter(
                user=request.user
            ).first()

            if not wallet:

                return Response(
                    {
                        'success': True,
                        'message': 'No wallet transactions found.',
                        'data': [],
                        'pagination': {
                            'count': 0,
                            'next': None,
                            'previous': None,
                            'current_page': 1,
                            'total_pages': 0
                        }
                    },
                    status=status.HTTP_200_OK
                )

            transactions = WalletTransaction.objects.filter(
                wallet=wallet,
                reason__in=[
                    WalletTransaction.TransactionReason.DEPOSIT,
                    WalletTransaction.TransactionReason.ORDER_PAYMENT,
                    WalletTransaction.TransactionReason.CANCELLATION_REFUND,
                    WalletTransaction.TransactionReason.RETURN_REFUND,
                    WalletTransaction.TransactionReason.REFERRAL_REWARD

                ]
            ).select_related(
                'related_order'
            ).order_by('-created_at')

            paginator = WalletTransactionPagination()

            page = paginator.paginate_queryset(
                transactions,
                request,
                view=self
            )

            results = []

            for item in page:

                related_order = item.related_order

                results.append({
                    'id': item.id,
                    'reference': str(item.reference),
                    'transaction_type': item.transaction_type,
                    'reason': item.reason,
                    'status': item.status,
                    'amount': str(item.amount),
                    'description': item.description,
                    'order_id': (
                        related_order.id
                        if related_order else None
                    ),
                    'order_number': (
                        related_order.order_number
                        if related_order else None
                    ),
                    'created_at': item.created_at
                })

            return Response(
                {
                    'success': True,
                    'message': (
                        'Wallet transaction history fetched successfully.'
                    ),
                    'data': results,
                    'pagination': {
                        'count': paginator.page.paginator.count,
                        'next': paginator.get_next_link(),
                        'previous': paginator.get_previous_link(),
                        'current_page': paginator.page.number,
                        'total_pages': (
                            paginator.page.paginator.num_pages
                        )
                    }
                },
                status=status.HTTP_200_OK
            )

        except Exception:

            logger.exception(
                'Wallet transaction history failed for user %s',
                request.user.id
            )

            return Response(
                {
                    'success': False,
                    'message': 'Unable to fetch wallet transactions.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
