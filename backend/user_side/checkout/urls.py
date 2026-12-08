
from django.urls import path

from .views import (
    CheckoutDetailsAPIView,
    PlaceOrderAPIView,
    CreateRazorpayOrderAPIView,
    VerifyRazorpayPaymentAPIView,
    RazorpayPaymentFailedAPIView,
    RetryRazorpayPaymentAPIView,
    ApplyCouponAPIView,
    RemoveCouponAPIView,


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

    path(
    'checkout/razorpay/create/',
    CreateRazorpayOrderAPIView.as_view(),
    name='create-razorpay-order'
    ),

    path(
    'checkout/razorpay/verify/',
    VerifyRazorpayPaymentAPIView.as_view(),
    name='verify-razorpay-payment'
    ),

    
    path(
        'checkout/razorpay/payment-failed/',
        RazorpayPaymentFailedAPIView.as_view(),
        name='razorpay-payment-failed'
    ),

    path(
    'checkout/razorpay/retry/',
    RetryRazorpayPaymentAPIView.as_view(),
    name='retry-razorpay-payment'
),

    path('checkout/coupon/apply/', ApplyCouponAPIView.as_view(), name='apply-coupon'),
    path('checkout/coupon/remove/', RemoveCouponAPIView.as_view(), name='remove-coupon'),


]
