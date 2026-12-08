
from django.urls import path

from .views import (
    AdminCouponListCreateAPIView,
    AdminCouponDetailAPIView,
    AdminCouponStatusAPIView,
)


urlpatterns = [

    # List all coupons and create coupon
    path(
        "coupon/",
        AdminCouponListCreateAPIView.as_view(),
        name="admin-coupon-list-create"
    ),

    # View particular coupon with usage history and edit
    path(
        "coupon/<int:coupon_id>/",
        AdminCouponDetailAPIView.as_view(),
        name="admin-coupon-detail"
    ),

    # Activate / Deactivate coupon
    path(
        "coupon/<int:coupon_id>/status/",
        AdminCouponStatusAPIView.as_view(),
        name="admin-coupon-status"
    ),

]
