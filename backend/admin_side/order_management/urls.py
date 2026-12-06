
from django.urls import path

from .views import (
    AdminOrderListAPIView,
    AdminOrderDetailAPIView,
    AdminOrderItemStatusUpdateAPIView,
    AdminOrderCancellationAPIView,
)


urlpatterns = [

    # Order list
    path(
        'orders/',
        AdminOrderListAPIView.as_view(),
        name='admin-order-list'
    ),

    # Order details
    path(
        'orders/<str:order_id>/',
        AdminOrderDetailAPIView.as_view(),
        name='admin-order-detail'
    ),

    # Update individual product status
    path(
        'orders/<str:order_id>/update-item-status/',
        AdminOrderItemStatusUpdateAPIView.as_view(),
        name='admin-order-item-status-update'
    ),

    # Cancel individual product
    path(
        'orders/<str:order_id>/cancel-item/',
        AdminOrderCancellationAPIView.as_view(),
        name='admin-order-item-cancel'
    ),

]
