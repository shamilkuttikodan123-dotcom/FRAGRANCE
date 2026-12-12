
from decimal import Decimal
from datetime import timedelta

from django.db import transaction
from django.db.models import Q,Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.core.exceptions import ObjectDoesNotExist
from user_side.checkout.product_service import update_primary_variant_after_stock_change
from rest_framework.exceptions import ValidationError
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from user_side.wallet.services import refund_to_wallet
from admin_side.products.models import Product, ProductSize

from user_side.checkout.models import (
    Order,
    OrderItem,
    OrderCancellation,
    ReturnRequest,
    OrderStatusHistory,
)

from .serializers import (
    UserOrderListSerializer,
    UserOrderDetailSerializer,
    UserOrderCancellationCreateSerializer,
    UserReturnRequestCreateSerializer,
    UserReturnDetailSerializer,
)
from admin_side.order_management.services import update_order_status,update_order_payment_status
from user_side.authentication.permission import IsCustomUser
from admin_side.coupons.models import CouponUsage
# 2. USER ORDER PAGINATION

class UserOrderPagination(PageNumberPagination):

    page_size = 5
    page_size_query_param = 'page_size'
    max_page_size = 20


# 3. USER ORDER LIST API

class UserOrderListAPIView(APIView):

    permission_classes = [IsCustomUser]

    def get(self, request):

        orders = Order.objects.filter(
            user=request.user
        ).prefetch_related(
            'items',
            'cancellations',
        )

        # SEARCH

        search = request.query_params.get(
            'search',
            ''
        ).strip()

        if search:

            orders = orders.filter(
                Q(order_number__icontains=search)
                | Q(items__product_name__icontains=search)
            ).distinct()

        # FILTER BY ORDER STATUS

        order_status = request.query_params.get(
            'order_status'
        )

        if order_status:

            valid_statuses = [
                choice[0]
                for choice in Order.ORDER_STATUS_CHOICES
            ]

            if order_status not in valid_statuses:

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

        # SORTING

        orders = orders.order_by('-created_at')

        # PAGINATION

        paginator = UserOrderPagination()

        paginated_orders = paginator.paginate_queryset(
            orders,
            request
        )

        serializer = UserOrderListSerializer(
            paginated_orders,
            many=True
        )

        return paginator.get_paginated_response({
            'success': True,
            'message': 'Orders retrieved successfully.',
            'orders': serializer.data,
        })


# 4. USER ORDER DETAIL API

class UserOrderDetailAPIView(APIView):

    permission_classes = [IsCustomUser]

    def get(self, request, order_id):

        order = get_object_or_404(
            Order.objects.filter(
                user=request.user
            ).select_related(
                'shipping_address'
            ).prefetch_related(
            'items__status_history',
            'items__product__images',
            'cancellations',
            'return_requests',
        ),
        order_number=order_id

        )

        serializer = UserOrderDetailSerializer(order)

        return Response(
            {
                'success': True,
                'message': 'Order details retrieved successfully.',
                'order': serializer.data,
            },
            status=status.HTTP_200_OK
        )


# 5. USER INDIVIDUAL PRODUCT CANCELLATION API
class UserOrderCancellationAPIView(APIView):

    permission_classes = [IsCustomUser]

    def post(self, request, order_id):

        with transaction.atomic():

            # 1. LOCK CUSTOMER ORDER

            order = get_object_or_404(
                Order.objects.select_for_update().filter(
                    user=request.user
                ),
                order_number=order_id
            )


          
           
            # 2. LOCK ALL ORDER ITEMS

            locked_items = list(
                OrderItem.objects.select_for_update().filter(
                    order=order
                )
            )

            


            locked_items_by_id = {
                item.id: item
                for item in locked_items
            }

            # 3. VALIDATE REQUEST

            serializer = UserOrderCancellationCreateSerializer(
                data=request.data,
                context={
                    'order': order,
                    'request': request,
                }
            )

            serializer.is_valid(
                raise_exception=True
            )

            requested_item_id = (
                serializer.validated_data['order_item'].id
            )

            order_item = locked_items_by_id.get(
                requested_item_id
            )

            if not order_item:
                raise ValidationError({
                    'order_item_id': 'Invalid product for this order.'
                })

            # 4. RECHECK ITEM STATUS

            if order_item.status not in [
                'Pending',
                'Processing',
            ]:
                raise ValidationError({
                    'order_item_id': (
                        'This product can no longer be cancelled. '
                        'Only Pending or Processing products can be cancelled.'
                    )
                })

            # 5. CHECK DUPLICATE CANCELLATION

            if OrderCancellation.objects.filter(
                order=order,
                order_item=order_item
            ).exists():
                raise ValidationError({
                    'detail': 'This product has already been cancelled.'
                })

            # 6. CALCULATE CANCELLED AMOUNT

            original_unit_price = (
                order_item.original_unit_price
                if order_item.original_unit_price is not None
                else order_item.unit_price
            )

            original_item_total = (
                original_unit_price * order_item.quantity
            ).quantize(Decimal('0.01'))

            cancelled_discount = (
                original_item_total - order_item.subtotal
            ).quantize(Decimal('0.01'))

            if cancelled_discount < Decimal('0.00'):
                cancelled_discount = Decimal('0.00')

            # 7. LOCK PRODUCT SIZE

            product_size = None

            if order_item.product_size_id:
                product_size = (
                    ProductSize.objects.select_for_update()
                    .filter(id=order_item.product_size_id)
                    .first()
                )

            # 8. LOCK PRODUCT

            product = None

            if order_item.product_id:
                product = (
                    Product.objects.select_for_update()
                    .filter(id=order_item.product_id)
                    .first()
                )

            # 9. RESTORE PRODUCT SIZE STOCK

            if product_size:
                product_size.stock_quantity += order_item.quantity

                product_size.save(
                    update_fields=['stock_quantity']
                )


            # ----------------------------------
            # 11. Update Primary Variant
            # ----------------------------------

            if product and product_size:

                update_primary_variant_after_stock_change(
                    product
                )

            # 10. RESTORE PRODUCT TOTAL STOCK

            if product:
                product.product_total_quantity += order_item.quantity

                product.status = (
                    'In Stock'
                    if product.product_total_quantity > 0
                    else 'Out of Stock'
                )

                product.save(
                    update_fields=[
                        'product_total_quantity',
                        'status',
                    ]
                )

            # 11. MARK ITEM CANCELLED

            old_status = order_item.status

            order_item.status = 'Cancelled'

            order_item.save(
                update_fields=['status']
            )

            # 12. CREATE CANCELLATION RECORD

            cancellation = OrderCancellation.objects.create(
                order=order,
                order_item=order_item,
                cancelled_by='Customer',
                reason=serializer.validated_data['reason'],
            )

            # 13. CREATE STATUS HISTORY

            OrderStatusHistory.objects.create(
                order_item=order_item,
                status='Cancelled',
                notes=(
                    f'Product status changed from '
                    f'{old_status} to Cancelled by Customer.'
                )
            )

            # 14. COMMON WALLET REFUND
            refund_amount = (
                order_item.subtotal
                - order_item.coupon_discount_amount
            ).quantize(Decimal('0.01'))

            refund_result = refund_to_wallet(
                order_item_id=order_item.id,
                amount=refund_amount,
                reason='CANCELLATION_REFUND',
                related_cancellation=cancellation,
                description=(
                    f'Cancellation refund for order '
                    f'{order.order_number}'
                )
            )


            # 15. UPDATE ORDER AMOUNTS

            # Reduce original subtotal.

            order.subtotal_amount = max(
                Decimal('0.00'),
                order.subtotal_amount - original_item_total
            )

            # Reduce product offer discount.

            order.discount_amount = max(
                Decimal('0.00'),
                order.discount_amount - cancelled_discount
            )

            # For WALLET orders, reduce wallet deduction
            # only when the refund is newly credited.

            if (
                order.payment_method == 'WALLET'
                and refund_result.get('success')
                and not refund_result.get('already_refunded')
            ):
                order.wallet_deduction = max(
                    Decimal('0.00'),
                    order.wallet_deduction
                    - refund_result['refund_amount']
                )

            # Calculate coupon discount for remaining items.

            remaining_coupon_discount = order.items.exclude(
                status='Cancelled'
            ).aggregate(
                total=Sum('coupon_discount_amount')
            )['total'] or Decimal('0.00')

            # Recalculate order total.

            order.total_amount = (
                order.subtotal_amount
                - order.discount_amount
                - remaining_coupon_discount
                + order.shipping_fee
            )

            order.total_amount = max(
                order.total_amount,
                Decimal('0.00')
            )

            order.save(
                update_fields=[
                    'subtotal_amount',
                    'discount_amount',
                    'wallet_deduction',
                    'total_amount',
                    'updated_at',
                ]
            )

            # 16. UPDATE ORDER PAYMENT STATUS

            updated_payment_status = update_order_payment_status(
                order
            )

            # 17. UPDATE MAIN ORDER STATUS

            updated_order_status = update_order_status(order)

        # 18. SUCCESS RESPONSE

        return Response(
            {
                'success': True,
                'message': 'Product cancelled successfully.',
                'order_status': updated_order_status,
                'order_payment_status': updated_payment_status,
                'total_amount': order.total_amount,

                'refund': refund_result,

                'cancellation': {
                    'id': cancellation.id,
                    'order_item': cancellation.order_item_id,
                    'product_name': cancellation.order_item.product_name,
                    'cancelled_by': cancellation.cancelled_by,
                    'reason': cancellation.reason,
                    'cancelled_at': cancellation.cancelled_at,
                }
            },
            status=status.HTTP_200_OK
        )


# 6. USER RETURN REQUEST API

class UserReturnRequestAPIView(APIView):

    permission_classes = [IsCustomUser]

    # GET RETURN REASONS

    def get(self, request, order_id):

        get_object_or_404(
            Order.objects.filter(
                user=request.user
            ),
            order_number=order_id
        )

        return Response(
            {
                'success': True,
                'reasons': [
                    {
                        'value': value,
                        'label': label
                    }
                    for value, label in ReturnRequest.RETURN_REASON_CHOICES
                ]
            },
            status=status.HTTP_200_OK
        )

    # SUBMIT RETURN REQUEST

    def post(self, request, order_id):

        with transaction.atomic():

            # 1. LOCK CUSTOMER ORDER

            order = get_object_or_404(
                Order.objects.select_for_update().filter(
                    user=request.user
                ),
                order_number=order_id
            )

            # 2. LOCK ALL ORDER ITEMS

            locked_items = list(
                OrderItem.objects.select_for_update().filter(
                    order=order
                )
            )

            locked_items_by_id = {
                item.id: item
                for item in locked_items
            }

            # 3. VALIDATE RETURN REQUEST

            serializer = UserReturnRequestCreateSerializer(
                data=request.data,
                context={
                    'order': order,
                    'request': request,
                }
            )

            serializer.is_valid(
                raise_exception=True
            )

            requested_item_id = (
                serializer.validated_data['order_item'].id
            )

            order_item = locked_items_by_id.get(
                requested_item_id
            )

            if not order_item:

                raise ValidationError({
                    'order_item_id': (
                        'Invalid product for this order.'
                    )
                })

            # 4. RECHECK ITEM DELIVERY STATUS

            if order_item.status != 'Delivered':

                raise ValidationError({
                    'order_item_id': (
                        'Only Delivered products can be returned.'
                    )
                })

            # 5. CHECK DELIVERY DATE

            if not order_item.delivered_at:

                raise ValidationError({
                    'detail': (
                        'Delivery date could not be determined '
                        'for this product.'
                    )
                })

            # 6. CHECK THREE-DAY RETURN DEADLINE

            return_deadline = (
                order_item.delivered_at + timedelta(days=3)
            )

            if timezone.now() > return_deadline:

                raise ValidationError({
                    'detail': (
                        'The return period has expired. '
                        'Returns are allowed only within 3 days '
                        'of product delivery.'
                    )
                })

            # 7. CHECK ANY EXISTING RETURN REQUEST

            existing_request = order_item.return_requests.exists()

            if existing_request:

                raise ValidationError({
                    'detail': (
                        'A return request has already been submitted '
                        'for this product. You cannot submit another request.'
                    )
                })

            # 8. CREATE RETURN REQUEST

            return_request = serializer.save(
                order_item=order_item
            )

         

        # 9. SUCCESS RESPONSE

        return Response(
            {
                'success': True,
                'message': (
                    'Return request submitted successfully. '
                    'It is waiting for admin review.'
                ),
                'return_request': {
                    'id': return_request.id,
                    'order_item': return_request.order_item_id,
                    'product_name': return_request.order_item.product_name,
                    'quantity': return_request.quantity,
                    'refund_amount': str(return_request.refund_amount),
                    'reason': return_request.reason,
                    'additional_comments': return_request.additional_comments,
                    'return_status': return_request.return_status,
                    'requested_at': return_request.requested_at,
                },
                'order_status': order.order_status,
                'product_status': order_item.status,
            },
            status=status.HTTP_201_CREATED
        )


# 7. USER ORDER INVOICE DATA API

class UserOrderInvoiceAPIView(APIView):

    permission_classes = [IsCustomUser]

    def get(self, request, order_id):

        # 1. GET CUSTOMER ORDER

        order = get_object_or_404(
            Order.objects.filter(
                user=request.user
            ).select_related(
                'shipping_address'
            ).prefetch_related(
                'items'
            ),
            order_number=order_id
        )

        # 2. SHIPPING ADDRESS

        address = None

        try:

            shipping_address = order.shipping_address

            address = {
                'full_name': shipping_address.full_name,
                'address_nickname': shipping_address.address_nickname,
                'phone': shipping_address.phone,
                'street_address': shipping_address.street_address,
                'city': shipping_address.city,
                'postal_code': shipping_address.postal_code,
                'country': shipping_address.country,
            }

        except ObjectDoesNotExist:
            pass

        # 3. ORDER ITEMS

        items = []

        for item in order.items.all():

            items.append({
                'id': item.id,
                'product_name': item.product_name,
                'product_size': (
                    f'{item.product_size_value} ml'
                    if item.product_size_value
                    else None
                ),
                'quantity': item.quantity,
                'unit_price': str(item.unit_price),
                'subtotal': str(item.subtotal),
                'status': item.status,
                'payment_status': item.payment_status,
            })

        # 4. INVOICE DATA

        invoice_data = {
            'invoice_number': f'INV-{order.order_number}',
            'invoice_date': order.created_at.strftime('%d-%m-%Y'),
            'order_number': order.order_number,
            'order_date': order.created_at.strftime('%d-%m-%Y %I:%M %p'),

            'order_status': order.order_status,
            'payment_method': order.payment_method,
            'payment_status': order.payment_status,

            'shipping_address': address,
            'items': items,

            'coupon_code': (
                    order.coupon.coupon_code
                    if order.coupon
                    else None
                ),

                'coupon_discount_amount': str(
                    order.coupon_discount_amount
                ),

            'subtotal_amount': str(order.subtotal_amount),
            'discount_amount': str(order.discount_amount),
            'shipping_fee': str(order.shipping_fee),
            'wallet_deduction': str(order.wallet_deduction),
            'total_amount': str(order.total_amount),

            'brand_name': 'FRAGRANCE',
        }

        return Response(
            {
                'success': True,
                'message': 'Invoice data retrieved successfully.',
                'invoice': invoice_data,
            },
            status=status.HTTP_200_OK
        )


# 8. USER RETURN DETAIL API

class UserReturnDetailAPIView(APIView):

    permission_classes = [IsCustomUser]

    def get(self, request, return_id):

        return_request = get_object_or_404(
            ReturnRequest.objects.filter(
                user=request.user
            ).select_related(
                'order',
                'order_item',
                'order_item__product',
                'order_item__product_size',
            ).prefetch_related(
                'order_item__product__images'
            ),
            id=return_id
        )

        serializer = UserReturnDetailSerializer(
            return_request
        )

        return Response(
            {
                'success': True,
                'message': 'Return details retrieved successfully.',
                'return_request': serializer.data,
            },
            status=status.HTTP_200_OK
        )
