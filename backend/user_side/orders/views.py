
from decimal import Decimal
from datetime import timedelta

from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.core.exceptions import ObjectDoesNotExist

from rest_framework.exceptions import ValidationError
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination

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
                    'order_item_id': (
                        'Invalid product for this order.'
                    )
                })

            # 4. RECHECK ITEM STATUS

            if order_item.status not in [
                'Pending',
                'Processing',
            ]:

                raise ValidationError({
                    'order_item_id': (
                        'This product can no longer be cancelled. '
                        'Only Pending or Processing products '
                        'can be cancelled.'
                    )
                })

            # 5. CHECK DUPLICATE CANCELLATION

            already_cancelled = OrderCancellation.objects.filter(
                order=order,
                order_item=order_item
            ).exists()

            if already_cancelled:

                raise ValidationError({
                    'detail': (
                        'This product has already been cancelled.'
                    )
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

            # 7. UPDATE ORDER AMOUNTS

            order.subtotal_amount = max(
                Decimal('0.00'),
                order.subtotal_amount - original_item_total
            )

            order.discount_amount = max(
                Decimal('0.00'),
                order.discount_amount - cancelled_discount
            )

            order.total_amount = (
                order.subtotal_amount
                - order.discount_amount
                + order.shipping_fee
                - order.wallet_deduction
            ).quantize(Decimal('0.01'))

            order.total_amount = max(
                Decimal('0.00'),
                order.total_amount
            )

            order.save(
                update_fields=[
                    'subtotal_amount',
                    'discount_amount',
                    'total_amount',
                    'updated_at',
                ]
            )

            # 8. LOCK PRODUCT SIZE

            product_size = None

            if order_item.product_size_id:

                product_size = (
                    ProductSize.objects.select_for_update()
                    .filter(
                        id=order_item.product_size_id
                    )
                    .first()
                )

            # 9. LOCK PRODUCT

            product = None

            if order_item.product_id:

                product = (
                    Product.objects.select_for_update()
                    .filter(
                        id=order_item.product_id
                    )
                    .first()
                )

            # 10. RESTORE PRODUCT SIZE STOCK

            if product_size:

                product_size.stock_quantity += order_item.quantity

                product_size.save(
                    update_fields=[
                        'stock_quantity'
                    ]
                )

            # 11. RESTORE PRODUCT TOTAL STOCK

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

            # 12. UPDATE ITEM STATUS

            order_item.status = 'Cancelled'

            order_item.save(
                update_fields=[
                    'status'
                ]
            )


            OrderStatusHistory.objects.create(
                order_item=order_item,
                status='Cancelled',
                notes='Product cancelled by customer.'
            )

            # UPDATE ORDER PAYMENT STATUS

            updated_payment_status = update_order_payment_status(
                order
            )

            # 13. CREATE CANCELLATION RECORD

            cancellation = OrderCancellation.objects.create(
                order=order,
                order_item=order_item,
                cancelled_by='Customer',
                reason=serializer.validated_data['reason'],
            )

            # 14. UPDATE MAIN ORDER STATUS

            updated_order_status = update_order_status(order)

        # 15. SUCCESS RESPONSE

        return Response(
            {
                'success': True,
                'message': 'Product cancelled successfully.',
                'order_status': updated_order_status,
                'order_payment_status': updated_payment_status,
                'total_amount': order.total_amount,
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
