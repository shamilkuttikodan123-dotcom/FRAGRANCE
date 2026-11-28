
from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from rest_framework.exceptions import ValidationError, PermissionDenied

from user_side.checkout.models import (
    Order,
    OrderItem,
    OrderStatusHistory,
    OrderCancellation,
)
from decimal import Decimal
from admin_side.products.models  import  Product,ProductSize
from .serializers import (
    AdminOrderListSerializer,
    AdminOrderDetailSerializer,
    AdminOrderStatusUpdateSerializer,
    AdminOrderCancellationCreateSerializer,
)


# =========================================
# 1. ADMIN PERMISSION
# =========================================

class IsAdminUserPermission(IsAuthenticated):

    def has_permission(self, request, view):

        if not super().has_permission(request, view):
            return False

        user = request.user

        return (
            user.is_staff
            or user.role == 'admin'
        )


# =========================================
# 2. ORDER PAGINATION
# =========================================

class AdminOrderPagination(PageNumberPagination):

    page_size = 10

    page_size_query_param = 'page_size'

    max_page_size = 50


# =========================================
# 3. ADMIN ORDER LIST API
# =========================================

class AdminOrderListAPIView(APIView):

    permission_classes = [IsAdminUserPermission]

    def get(self, request):

        orders = Order.objects.select_related(
            'user'
        ).all()

        # -------------------------------------
        # CLEAR SEARCH / FILTER / SORT
        # -------------------------------------

        clear = request.query_params.get(
            'clear',
            ''
        ).lower()

        if clear == 'true':
            orders = orders.order_by('-created_at')

        else:

            # ---------------------------------
            # SEARCH
            # ---------------------------------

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

            # ---------------------------------
            # FILTER BY ORDER STATUS
            # ---------------------------------

            order_status = request.query_params.get(
                'order_status'
            )

            if order_status:

                orders = orders.filter(
                    order_status=order_status
                )

            # ---------------------------------
            # FILTER BY PAYMENT STATUS
            # ---------------------------------

            payment_status = request.query_params.get(
                'payment_status'
            )

            if payment_status:

                orders = orders.filter(
                    payment_status=payment_status
                )

            # ---------------------------------
            # SORTING
            # ---------------------------------

            sort_by = request.query_params.get(
                'sort_by',
                '-created_at'
            )

            allowed_sort_fields = [
                'created_at',
                '-created_at',
                'total_amount',
                '-total_amount',
                'order_number',
                '-order_number',
                'order_status',
                '-order_status',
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

        # -------------------------------------
        # PAGINATION
        # -------------------------------------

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
                'orders': serializer.data
            }
        )


# =========================================
# 4. ADMIN ORDER DETAIL API
# =========================================

class AdminOrderDetailAPIView(APIView):

    permission_classes = [IsAdminUserPermission]

    def get(self, request, order_id):

        order = get_object_or_404(
            Order.objects.select_related(
                'user',
                'shipping_address'
            ).prefetch_related(
                'items',
                'payments',
                'status_history',
                'cancellations',
            ),
            id=order_id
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


# =========================================
# 5. ADMIN ORDER STATUS UPDATE API
# =========================================

class AdminOrderStatusUpdateAPIView(APIView):

    permission_classes = [IsAdminUserPermission]

    def patch(self, request, order_id):

        with transaction.atomic():

            order = get_object_or_404(
                Order.objects.select_for_update(),
                id=order_id
            )

            serializer = AdminOrderStatusUpdateSerializer(
                order,
                data=request.data,
                partial=True
            )

            serializer.is_valid(
                raise_exception=True
            )

            serializer.save()

        return Response(
            {
                'success': True,
                'message': 'Order status updated successfully.',
                'order_status': order.order_status
            },
            status=status.HTTP_200_OK
        )


# =========================================
# 6. ADMIN ORDER CANCELLATION API
# =========================================

class AdminOrderCancellationAPIView(APIView):

    permission_classes = [IsAdminUserPermission]

    def post(self, request, order_id):

        # -------------------------------------
        # VALIDATE REQUEST DATA
        # -------------------------------------

        serializer = AdminOrderCancellationCreateSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        order_item_id = serializer.validated_data.get(
            'order_item_id'
        )

        reason = serializer.validated_data['reason'].strip()

        if not reason:

            raise ValidationError(
                {
                    'reason': 'Cancellation reason is required.'
                }
            )

        with transaction.atomic():

            # ---------------------------------
            # LOCK ORDER
            # ---------------------------------

            order = get_object_or_404(
                Order.objects.select_for_update(),
                id=order_id
            )

            # ---------------------------------
            # CHECK ORDER STATUS
            # ---------------------------------

            if order.order_status not in [
                'Pending',
                'Processing'
            ]:

                raise ValidationError(
                    {
                        'detail': (
                            'Only Pending or Processing orders '
                            'can be cancelled.'
                        )
                    }
                )

            # ---------------------------------
            # GET ACTIVE ORDER ITEMS
            # ---------------------------------

            order_items = list(
                OrderItem.objects.select_for_update().filter(
                    order=order,
                    status='Active'
                )
            )

            if not order_items:

                raise ValidationError(
                    {
                        'detail': 'No active items available for cancellation.'
                    }
                )

            # ---------------------------------
            # FULL ORDER / SINGLE ITEM
            # ---------------------------------

            if order_item_id is not None:

                # SINGLE ITEM CANCELLATION

                order_item = next(
                    (
                        item for item in order_items
                        if item.id == order_item_id
                    ),
                    None
                )

                if order_item is None:

                    raise ValidationError(
                        {
                            'order_item_id': (
                                'Invalid item or item already cancelled.'
                            )
                        }
                    )

                items_to_cancel = [order_item]

            else:

                # FULL ORDER CANCELLATION

                items_to_cancel = order_items

            # -------------------------------------
            # DEDUCT CANCELLED PRODUCT PRICE
            # -------------------------------------

            cancelled_amount = sum(
                (item.subtotal for item in items_to_cancel),
                Decimal('0.00')
            )

            order.subtotal_amount -= cancelled_amount
            order.total_amount -= cancelled_amount

            order.save(
                update_fields=[
                    'subtotal_amount',
                    'total_amount',
                    'updated_at'
                ]
            )



            # ---------------------------------
            # LOCK PRODUCT SIZE RECORDS
            # ---------------------------------

            size_ids = {
                item.product_size_id
                for item in items_to_cancel
                if item.product_size_id
            }

            locked_sizes = {
                size.id: size
                for size in ProductSize.objects.select_for_update().filter(
                    id__in=size_ids
                )
            }

            # ---------------------------------
            # LOCK PRODUCT RECORDS
            # ---------------------------------

            product_ids = {
                item.product_id
                for item in items_to_cancel
                if item.product_id
            }

            locked_products = {
                product.id: product
                for product in Product.objects.select_for_update().filter(
                    id__in=product_ids
                )
            }

            # ---------------------------------
            # RESTORE STOCK
            # ---------------------------------

            product_stock_changes = {}

            for item in items_to_cancel:

                quantity = item.quantity

                # Restore ProductSize stock

                product_size = locked_sizes.get(
                    item.product_size_id
                )

                if product_size:

                    product_size.stock_quantity += quantity

                    product_size.save(
                        update_fields=['stock_quantity']
                    )

                # Restore Product total stock

                product = locked_products.get(
                    item.product_id
                )

                if product:

                    product.product_total_quantity += quantity

                    product_stock_changes[product.id] = product

                # Mark item as cancelled

                item.status = 'Cancelled'

                item.save(
                    update_fields=['status']
                )

            # ---------------------------------
            # UPDATE PRODUCT STATUS
            # ---------------------------------

            for product in product_stock_changes.values():

                product.status = (
                    'In Stock'
                    if product.product_total_quantity > 0
                    else 'Out of Stock'
                )

                product.save(
                    update_fields=[
                        'product_total_quantity',
                        'status'
                    ]
                )

            # ---------------------------------
            # CREATE CANCELLATION RECORD
            # ---------------------------------

            if order_item_id is None:

                # Full order cancellation

                OrderCancellation.objects.create(
                    order=order,
                    order_item=None,
                    cancelled_by='Admin',
                    reason=reason
                )

            else:

                # Single product cancellation

                OrderCancellation.objects.create(
                    order=order,
                    order_item=items_to_cancel[0],
                    cancelled_by='Admin',
                    reason=reason
                )

            # ---------------------------------
            # CHECK REMAINING ACTIVE ITEMS
            # ---------------------------------

            remaining_items = OrderItem.objects.filter(
                order=order,
                status='Active'
            ).exists()

            if not remaining_items:

                old_status = order.order_status

                order.order_status = 'Cancelled'

                order.save(
                    update_fields=[
                        'order_status',
                        'updated_at'
                    ]
                )

                OrderStatusHistory.objects.create(
                    order=order,
                    status='Cancelled',
                    notes=(
                        f'Order cancelled by Admin. Reason: {reason}'
                    )
                )

           
        return Response(
            {
                'success': True,
                'message': (
                    'Order cancelled successfully.'
                    if order.order_status == 'Cancelled'
                    else 'Order item cancelled successfully.'
                ),
                'order_status': order.order_status,
                'total_amount': order.total_amount,
            },
            status=status.HTTP_200_OK
        )