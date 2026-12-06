
from django.urls import path

from .views import (
    UserOrderListAPIView,
    UserOrderDetailAPIView,
    UserOrderCancellationAPIView,
    UserReturnRequestAPIView,
    UserOrderInvoiceAPIView,
    UserReturnDetailAPIView,
)


urlpatterns = [

    path(
        'orders/',
        UserOrderListAPIView.as_view(),
        name='user-order-list'
    ),

    path(
        'orders/<str:order_id>/',
        UserOrderDetailAPIView.as_view(),
        name='user-order-detail'
    ),

    path(
        'orders/<str:order_id>/cancel/',
        UserOrderCancellationAPIView.as_view(),
        name='user-order-cancel'
    ),

    path(
        'orders/<str:order_id>/return/',
        UserReturnRequestAPIView.as_view(),
        name='user-order-return'
    ),

    path(
        'orders/<str:order_id>/invoice/',
        UserOrderInvoiceAPIView.as_view(),
        name='user-order-invoice'
    ),

    path(
        'orders/returns/<int:return_id>/',
        UserReturnDetailAPIView.as_view(),
        name='user-return-detail'
    ),

]
