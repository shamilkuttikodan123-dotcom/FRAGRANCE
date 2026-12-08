
from django.urls import path

from .views import (
    WalletDetailsAPIView,
    WalletPayAPIView,
    WalletTransactionHistoryAPIView,
)

urlpatterns = [

    path(
        'wallet/',
        WalletDetailsAPIView.as_view(),
        name='wallet-details'
    ),

    path(
        'wallet/pay/',
        WalletPayAPIView.as_view(),
        name='wallet-pay'
    ),

    path(
        'wallet/transactions/',
        WalletTransactionHistoryAPIView.as_view(),
        name='wallet-transactions'
    ),

]
