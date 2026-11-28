
from django.urls import path

from .views import (
    CheckoutDetailsAPIView,
    PlaceOrderAPIView
)

urlpatterns = [

    path(
        'checkout/',
        CheckoutDetailsAPIView.as_view(),
        name='checkout-details'
    ),

    path(
        'checkout/place-order/',
        PlaceOrderAPIView.as_view(),
        name='place-order'
    ),

]
