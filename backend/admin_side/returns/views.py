
from django.db import transaction
from django.db.models import Q, Prefetch
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from rest_framework.exceptions import ValidationError

from admin_side.products.models import (
    Product,
    ProductImage,
    ProductSize,
)

from user_side.checkout.models import (
    ReturnRequest,
    Order,
    OrderItem,
    OrderStatusHistory,
)

from .serializers import (
    AdminReturnListSerializer,
    AdminReturnDetailSerializer,
    AdminReturnStatusUpdateSerializer,
)

from admin_side.order_management.services import update_order_status
from admin_side.admin_auth.permission import IsCustomAdmin






class AdminReturnPagination(PageNumberPagination):

    page_size = 5
    page_size_query_param = 'page_size'
    max_page_size = 50



# 4. ADMIN RETURN LIST API

class AdminReturnListAPIView(APIView):

    permission_classes = [IsCustomAdmin]

    def get(self, request):

        returns = ReturnRequest.objects.select_related(
            'user',
            'order',
            'order_item',
            'order_item__product',
        ).prefetch_related(
            Prefetch(
                'order_item__product__images',
                queryset=ProductImage.objects.order_by(
                    '-is_primary',
                    'created_at'
                )
            )
        )

        # CLEAR SEARCH / FILTER / SORT

        clear = request.query_params.get(
            'clear',
            ''
        ).lower()

        if clear == 'true':

            returns = returns.order_by('-requested_at')

        else:

            # SEARCH

            search = request.query_params.get(
                'search',
                ''
            ).strip()

            if search:

                returns = returns.filter(
                    Q(order__order_number__istartswith=search)
                    | Q(user__full_name__istartswith=search)
                    | Q(user__email__istartswith=search)
                    | Q(order_item__product_name__istartswith=search)
                ).distinct()

            # FILTER BY RETURN STATUS

            return_status = request.query_params.get(
                'return_status'
            )

            if return_status:

                valid_statuses = [
                    choice[0]
                    for choice in ReturnRequest.RETURN_STATUS_CHOICES
                ]

                if return_status not in valid_statuses:

                    return Response(
                        {
                            'success': False,
                            'message': 'Invalid return status.'
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                returns = returns.filter(
                    return_status=return_status
                )

            # SORTING

            sort_by = request.query_params.get(
                'sort_by',
                '-requested_at'
            )

            allowed_sort_fields = [
                'requested_at',
                '-requested_at',
            ]

            if sort_by not in allowed_sort_fields:

                return Response(
                    {
                        'success': False,
                        'message': 'Invalid sorting field.'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            returns = returns.order_by(sort_by)

        # RETURN STATUS COUNTS

        all_returns = ReturnRequest.objects.all()

        status_counts = {
            'total_returns': all_returns.count(),

            'requested': all_returns.filter(
                return_status='Requested'
            ).count(),

            'approved': all_returns.filter(
                return_status='Approved'
            ).count(),

            'rejected': all_returns.filter(
                return_status='Rejected'
            ).count(),
        }

        # ---------------------------------
        # PAGINATION
        # ---------------------------------

        paginator = AdminReturnPagination()

        paginated_returns = paginator.paginate_queryset(
            returns,
            request
        )

        serializer = AdminReturnListSerializer(
            paginated_returns,
            many=True
        )

        return paginator.get_paginated_response(
            {
                'success': True,
                'message': 'Return requests retrieved successfully.',
                'returns': serializer.data,
                'stats': status_counts,
            }
        )


# 5. ADMIN RETURN DETAIL API

class AdminReturnDetailAPIView(APIView):

    permission_classes = [IsCustomAdmin]

    def get(self, request, return_id):

        return_request = get_object_or_404(
            ReturnRequest.objects.select_related(
                'user',
                'order',
                'order_item',
                'order__shipping_address',
                'order_item__product',
            ).prefetch_related(
                Prefetch(
                    'order_item__product__images',
                    queryset=ProductImage.objects.order_by(
                        '-is_primary',
                        'created_at'
                    )
                )
            ),
            id=return_id
        )

        serializer = AdminReturnDetailSerializer(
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


# 6. RESTORE RETURNED PRODUCT STOCK

def restore_returned_product_stock(return_request):

    # LOCK ORDER ITEM

    order_item = get_object_or_404(
        OrderItem.objects.select_for_update(),
        id=return_request.order_item_id,
        order_id=return_request.order_id
    )

    # VALIDATE RETURN QUANTITY

    if return_request.quantity != order_item.quantity:

        raise ValidationError({
            'quantity': (
                'Return quantity must match the complete '
                'ordered product quantity.'
            )
        })

    # ONLY DELIVERED ITEMS CAN BE RETURNED

    if order_item.status != 'Delivered':

        raise ValidationError({
            'detail': (
                'Only delivered products can be approved for return.'
            )
        })

    quantity = return_request.quantity

    # LOCK PRODUCT SIZE

    product_size = None

    if order_item.product_size_id:

        product_size = ProductSize.objects.select_for_update().filter(
            id=order_item.product_size_id
        ).first()

    # GET PRODUCT ID

    product_id = order_item.product_id

    if not product_id and product_size:

        product_id = product_size.product_id

    # LOCK PRODUCT

    product = None

    if product_id:

        product = Product.objects.select_for_update().filter(
            id=product_id
        ).first()

    # RESTORE PRODUCT SIZE STOCK

    if product_size:

        product_size.stock_quantity += quantity

        product_size.save(
            update_fields=[
                'stock_quantity',
            ]
        )

    # RESTORE PRODUCT TOTAL STOCK

    if product:

        product.product_total_quantity += quantity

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

    # MARK ORDER ITEM AS RETURNED

    old_status = order_item.status

    order_item.status = 'Returned'

    order_item.save(
        update_fields=[
            'status',
        ]
    )

    # CREATE PRODUCT STATUS HISTORY

    OrderStatusHistory.objects.create(
        order_item=order_item,
        status='Returned',
        notes=(
            f'Product status changed from '
            f'{old_status} to Returned by Admin. '
            f'Return request #{return_request.id} approved.'
        )
    )

    return order_item

# 7. ADMIN RETURN STATUS UPDATE API

class AdminReturnStatusUpdateAPIView(APIView):

    permission_classes = [IsCustomAdmin]

    def patch(self, request, return_id):

        with transaction.atomic():

            # GET ORDER ID

            initial_return = get_object_or_404(
                ReturnRequest.objects.only(
                    'id',
                    'order_id'
                ),
                id=return_id
            )

            # LOCK ORDER FIRST

            order = get_object_or_404(
                Order.objects.select_for_update(),
                id=initial_return.order_id
            )

            # LOCK RETURN REQUEST

            return_request = get_object_or_404(
                ReturnRequest.objects.select_for_update(),
                id=return_id,
                order=order
            )

            # VALIDATE RETURN STATUS

            serializer = AdminReturnStatusUpdateSerializer(
                return_request,
                data=request.data
            )

            serializer.is_valid(
                raise_exception=True
            )

            new_status = serializer.validated_data[
                'return_status'
            ]

            # APPROVE RETURN

            if new_status == 'Approved':

                # Restore stock and change OrderItem
                # status from Delivered to Returned.

                restore_returned_product_stock(
                    return_request
                )

            # SAVE RETURN REQUEST STATUS

            serializer.save()

            # AUTOMATICALLY UPDATE MAIN ORDER

            if new_status == 'Approved':

                update_order_status(order)

        # SUCCESS MESSAGE

        if new_status == 'Approved':

            message = (
                'Return request approved successfully. '
                'Product status updated to Returned and stock restored.'
            )

        else:

            message = (
                'Return request rejected successfully. '
                'Product status remains Delivered. Stock was not restored.'
            )

        # SUCCESS RESPONSE

        return Response(
            {
                'success': True,
                'message': message,
                'return_status': return_request.return_status,
                'order_item_status': return_request.order_item.status,
                'order_status': order.order_status,
            },
            status=status.HTTP_200_OK
        )
