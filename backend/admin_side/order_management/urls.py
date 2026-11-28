
from django.urls import path

from .views import (
    AdminOrderListAPIView,
    AdminOrderDetailAPIView,
    AdminOrderStatusUpdateAPIView,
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
        'orders/<int:order_id>/',
        AdminOrderDetailAPIView.as_view(),
        name='admin-order-detail'
    ),

    # Update order status
    path(
        'orders/<int:order_id>/update-status/',
        AdminOrderStatusUpdateAPIView.as_view(),
        name='admin-order-status-update'
    ),

    # Cancel order / individual item
    path(
        'orders/<int:order_id>/cancel/',
        AdminOrderCancellationAPIView.as_view(),
        name='admin-order-cancel'
    ),

]
