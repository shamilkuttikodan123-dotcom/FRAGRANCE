from django.urls import path

from .views import (
    ReferralListAPIView,
    ReferralDetailAPIView,
    ReferralSettingsAPIView,
)


urlpatterns = [

    path(
        'referral/',
        ReferralListAPIView.as_view(),
        name='referral-list'
    ),

    path(
        'referral/<int:pk>/',
        ReferralDetailAPIView.as_view(),
        name='referral-detail'
    ),

    path(
        'referral/settings/',
        ReferralSettingsAPIView.as_view(),
        name='referral-settings'
    ),

]