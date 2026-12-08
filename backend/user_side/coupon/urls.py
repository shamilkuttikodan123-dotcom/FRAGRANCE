from django.urls import path

from .views import UserAvailableCouponsAPIView,UserReferralAPIView


urlpatterns = [
    path(
        "coupon/",
        UserAvailableCouponsAPIView.as_view(),
        name="user-available-coupons"
    ),

    path(
        'referral/',
        UserReferralAPIView.as_view(),
        name='user-referral'
    ),

       
]