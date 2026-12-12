
from decimal import Decimal

from django.db import transaction
from django.db.models import Q, Count
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from rest_framework.exceptions import ValidationError

from user_side.checkout.models import (
    Order,
    OrderItem,
    OrderStatusHistory,
    OrderCancellation,
)

from admin_side.products.models import Product, ProductSize
from user_side.wallet.services import refund_to_wallet
from .serializers import (
    AdminOrderListSerializer,
    AdminOrderDetailSerializer,
    AdminOrderItemStatusUpdateSerializer,
    AdminOrderCancellationCreateSerializer,
)
from .services import update_order_payment_status,update_order_status
from admin_side.admin_auth.permission import IsCustomAdmin
from user_side.checkout.product_service import update_primary_variant_after_stock_change

# 1. ORDER PAGINATION

class AdminOrderPagination(PageNumberPagination):

    page_size = 5
    page_size_query_param = 'page_size'
    max_page_size = 50


# 2. ADMIN ORDER LIST API

class AdminOrderListAPIView(APIView):

    permission_classes = [IsCustomAdmin]

    def get(self, request):




        # COMPLETE ORDER STATISTICS

        stats = OrderItem.objects.aggregate(
        total_orders=Count('id'),
        pending=Count('id', filter=Q(status='Pending')),
        processing=Count('id', filter=Q(status='Processing')),
        shipped=Count('id', filter=Q(status='Shipped')),
        delivered=Count('id', filter=Q(status='Delivered')),
        cancelled=Count('id', filter=Q(status='Cancelled')),
        returned=Count('id', filter=Q(status='Returned')),
    )

        orders = Order.objects.select_related(
            'user'
        ).all()

        clear = request.query_params.get(
            'clear',
            ''
        ).lower()

        # CLEAR FILTERS

        if clear == 'true':

            orders = orders.order_by('-created_at')

        else:

            # SEARCH

            search = request.query_params.get(
                'search',
                ''
            ).strip()

            if search:

                orders = orders.filter(
                    Q(order_number__icontains=search)
                    | Q(user__full_name__icontains=search)
                    | Q(user__email__icontains=search)
                )

            # ORDER STATUS FILTER

            order_status = request.query_params.get(
                'order_status'
            )

            if order_status:

                valid_order_statuses = [
                    choice[0]
                    for choice in Order.ORDER_STATUS_CHOICES
                ]

                if order_status not in valid_order_statuses:

                    return Response(
                        {
                            'success': False,
                            'message': 'Invalid order status.'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                orders = orders.filter(
                    order_status=order_status
                )

            # PAYMENT STATUS FILTER
            payment_status = request.query_params.get(
                'payment_status'
            )

            if payment_status:

                valid_payment_statuses = [
                    choice[0]
                    for choice in Order.PAYMENT_STATUS_CHOICES
                ]

                if payment_status not in valid_payment_statuses:

                    return Response(
                        {
                            'success': False,
                            'message': 'Invalid payment status.'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                orders = orders.filter(
                    payment_status=payment_status
                )

            # SORTING

            sort_by = request.query_params.get(
                'sort_by',
                '-created_at'
            )

            allowed_sort_fields = [
                'created_at',
                '-created_at',
            ]

            if sort_by not in allowed_sort_fields:

                return Response(
                    {
                        'success': False,
                        'message': 'Invalid sorting field.'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            orders = orders.order_by(sort_by)

        # PAGINATION

        paginator = AdminOrderPagination()

        paginated_orders = paginator.paginate_queryset(
            orders,
            request
        )

        serializer = AdminOrderListSerializer(
            paginated_orders,
            many=True
        )

        return paginator.get_paginated_response(
            {
                'success': True,
                'message': 'Orders retrieved successfully.',
                'orders': serializer.data,
                'stats': stats
            }
        )


# 3. ADMIN ORDER DETAIL API

class AdminOrderDetailAPIView(APIView):

    permission_classes = [IsCustomAdmin]

    def get(self, request, order_id):

        order = get_object_or_404(
            Order.objects.select_related(
                'user',
                'shipping_address'
            ).prefetch_related(
                'items__status_history',
                'cancellations',
                'return_requests__order_item',

            ),
            order_number=order_id
        )

        serializer = AdminOrderDetailSerializer(order)

        return Response(
            {
                'success': True,
                'message': 'Order details retrieved successfully.',
                'order': serializer.data
            },
            status=status.HTTP_200_OK
        )


# 6. ADMIN INDIVIDUAL ITEM STATUS UPDATE API

class AdminOrderItemStatusUpdateAPIView(APIView):

    permission_classes = [IsCustomAdmin]

    def patch(self, request, order_id):

        with transaction.atomic():

            # LOCK ORDER

            order = get_object_or_404(
                Order.objects.select_for_update(),
                order_number=order_id
            )

            # VALIDATE REQUEST

            serializer = AdminOrderItemStatusUpdateSerializer(
                data=request.data,
                context={
                    'order': order
                }
            )

            serializer.is_valid(
                raise_exception=True
            )

            validated_item = serializer.validated_data['order_item']
            new_status = serializer.validated_data['status']

            # LOCK ORDER ITEM

            order_item = get_object_or_404(
                OrderItem.objects.select_for_update(),
                id=validated_item.id,
                order=order
            )

            old_status = order_item.status

            # UPDATE ITEM STATUS

            order_item.status = new_status

            update_fields = ['status']


            # SET DELIVERY DATE AND ITEM PAYMENT

            if new_status == 'Delivered':

                order_item.delivered_at = timezone.now()

                # Delivered item becomes Paid
                order_item.payment_status = 'Paid'

                update_fields.extend([
                    'delivered_at',
                    'payment_status'
                ])

            order_item.save(
                update_fields=update_fields
            )



            # CREATE PRODUCT STATUS HISTORY

            OrderStatusHistory.objects.create(
                order_item=order_item,
                status=new_status,
                notes=(
                    f'Product status changed from '
                    f'{old_status} to {new_status} by Admin.'
                )
            )

            # AUTOMATICALLY UPDATE ORDER PAYMENT

            updated_payment_status = update_order_payment_status(
                order
            )


            # AUTOMATICALLY UPDATE MAIN ORDER

            updated_order_status = update_order_status(
                order
                
            )

        return Response(
            {
                'success': True,
                'message': 'Product status updated successfully.',
                'order_item_id': order_item.id,
                'product_name': order_item.product_name,
                'item_status': order_item.status,
                'delivered_at': order_item.delivered_at,
                'order_status': updated_order_status,
                'item_payment_status': order_item.payment_status,
                'order_payment_status': updated_payment_status,
            },
            status=status.HTTP_200_OK
        )


# 7. ADMIN INDIVIDUAL PRODUCT CANCELLATION API

class AdminOrderCancellationAPIView(APIView):

    permission_classes = [IsCustomAdmin]

    def post(self, request, order_id):

        with transaction.atomic():

            # ---------------------------------
            # 1. LOCK ORDER
            # ---------------------------------

            order = get_object_or_404(
                Order.objects.select_for_update(),
                order_number=order_id
            )

            # ---------------------------------
            # 2. VALIDATE REQUEST
            # ---------------------------------

            serializer = AdminOrderCancellationCreateSerializer(
                data=request.data,
                context={"order": order}
            )

            serializer.is_valid(raise_exception=True)

            validated_item = serializer.validated_data["order_item"]
            reason = serializer.validated_data["reason"]

            # ---------------------------------
            # 3. LOCK ORDER ITEM
            # ---------------------------------

            order_item = get_object_or_404(
                OrderItem.objects.select_for_update(),
                id=validated_item.id,
                order=order,
                status__in=["Pending", "Processing"]
            )

            # ---------------------------------
            # 4. CHECK DUPLICATE CANCELLATION
            # ---------------------------------

            if OrderCancellation.objects.filter(
                order=order,
                order_item=order_item
            ).exists():

                raise ValidationError({
                    "order_item_id": (
                        "This product has already been cancelled."
                    )
                })

            # ---------------------------------
            # 5. VALIDATE ORIGINAL PRICE
            # ---------------------------------

            if order_item.original_unit_price is None:

                raise ValidationError({
                    "detail": "Original product price is unavailable."
                })

            # ---------------------------------
            # 6. CALCULATE ITEM AMOUNTS
            # ---------------------------------

            original_item_total = (
                order_item.original_unit_price
                * order_item.quantity
            ).quantize(Decimal("0.01"))

            cancelled_discount = (
                original_item_total - order_item.subtotal
            ).quantize(Decimal("0.01"))

            item_coupon_discount = (
                order_item.coupon_discount_amount
            ).quantize(Decimal("0.01"))

            if cancelled_discount < Decimal("0.00"):

                raise ValidationError({
                    "detail": "Invalid product discount calculation."
                })

            if (
                item_coupon_discount < Decimal("0.00")
                or item_coupon_discount > order_item.subtotal
            ):

                raise ValidationError({
                    "detail": "Invalid item coupon discount allocation."
                })

            # Actual amount paid for this item after coupon.
            refund_amount = (
                order_item.subtotal - item_coupon_discount
            ).quantize(Decimal("0.01"))

            # ---------------------------------
            # 7. RESTORE PRODUCT STOCK
            # ---------------------------------

            product_size = None
            product = None

            if order_item.product_size_id:

                product_size = ProductSize.objects.select_for_update().filter(
                    id=order_item.product_size_id
                ).first()

            if order_item.product_id:

                product = Product.objects.select_for_update().filter(
                    id=order_item.product_id
                ).first()

            if product_size:

                product_size.stock_quantity += order_item.quantity

                product_size.save(
                    update_fields=["stock_quantity"]
                )

            if product:

                product.product_total_quantity += order_item.quantity

                product.status = (
                    "In Stock"
                    if product.product_total_quantity > 0
                    else "Out of Stock"
                )

                product.save(
                    update_fields=[
                        "product_total_quantity",
                        "status"
                    ]
                )


            # ---------------------------------
            # 8. UPDATE PRIMARY VARIANT
            # ---------------------------------

            if product and product_size:

                update_primary_variant_after_stock_change(
                    product
                )

            # ---------------------------------
            # 8. MARK ITEM CANCELLED
            # ---------------------------------

            old_status = order_item.status

            order_item.status = "Cancelled"

            order_item.save(
                update_fields=["status"]
            )

            # ---------------------------------
            # 9. CREATE CANCELLATION RECORD
            # ---------------------------------

            cancellation = OrderCancellation.objects.create(
                order=order,
                order_item=order_item,
                cancelled_by="Admin",
                reason=reason
            )

            # ---------------------------------
            # 10. CREATE STATUS HISTORY
            # ---------------------------------

            OrderStatusHistory.objects.create(
                order_item=order_item,
                status="Cancelled",
                notes=(
                    f"Product status changed from "
                    f"{old_status} to Cancelled by Admin."
                )
            )

            # ---------------------------------
            # 11. WALLET REFUND
            # ---------------------------------

            refund_result = refund_to_wallet(
                order_item_id=order_item.id,
                amount=refund_amount,
                reason="CANCELLATION_REFUND",
                related_cancellation=cancellation,
                description=(
                    f"Cancellation refund for order {order.order_number}"
                )
            )

            # ---------------------------------
            # 12. UPDATE ORDER AMOUNTS
            # ---------------------------------

            # Remove cancelled item's original amount.
            order.subtotal_amount = max(
                Decimal("0.00"),
                order.subtotal_amount - original_item_total
            )

            # Remove cancelled item's product offer discount.
            order.discount_amount = max(
                Decimal("0.00"),
                order.discount_amount - cancelled_discount
            )

            # Remove cancelled item's allocated coupon share.
            order.coupon_discount_amount = max(
                Decimal("0.00"),
                order.coupon_discount_amount - item_coupon_discount
            )

            # For wallet orders, adjust the amount retained
            # in the original wallet deduction.
            if (
                order.payment_method == "WALLET"
                and refund_result.get("success")
                and not refund_result.get("already_refunded")
            ):

                order.wallet_deduction = max(
                    Decimal("0.00"),
                    order.wallet_deduction - refund_amount
                )

            # Recalculate remaining order payable amount.
            order.total_amount = (
                order.subtotal_amount
                - order.discount_amount
                - order.coupon_discount_amount
                + order.shipping_fee
            )

            order.total_amount = max(
                Decimal("0.00"),
                order.total_amount
            ).quantize(Decimal("0.01"))

            order.save(
                update_fields=[
                    "subtotal_amount",
                    "discount_amount",
                    "coupon_discount_amount",
                    "wallet_deduction",
                    "total_amount",
                    "updated_at"
                ]
            )

            # ---------------------------------
            # 13. UPDATE ORDER PAYMENT STATUS
            # ---------------------------------

            updated_payment_status = update_order_payment_status(
                order
            )

            # ---------------------------------
            # 14. UPDATE MAIN ORDER STATUS
            # ---------------------------------

            updated_order_status = update_order_status(
                order
            )

        # ---------------------------------
        # 15. RESPONSE
        # ---------------------------------

        return Response(
            {
                "success": True,
                "message": "Product cancelled successfully.",

                "order_item_id": order_item.id,
                "product_name": order_item.product_name,

                "item_status": order_item.status,
                "item_payment_status": order_item.payment_status,

                "refund": refund_result,
                "refund_amount": refund_amount,

                "order_status": updated_order_status,
                "order_payment_status": updated_payment_status,

                "subtotal_amount": order.subtotal_amount,
                "discount_amount": order.discount_amount,
                "coupon_discount_amount": order.coupon_discount_amount,
                "wallet_deduction": order.wallet_deduction,
                "total_amount": order.total_amount,
            },
            status=status.HTTP_200_OK
        )
