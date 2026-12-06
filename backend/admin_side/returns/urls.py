
from django.urls import path

from .views import (
    AdminReturnListAPIView,
    AdminReturnDetailAPIView,
    AdminReturnStatusUpdateAPIView,
)


urlpatterns = [

    # Return list
    path(
        'returns/',
        AdminReturnListAPIView.as_view(),
        name='admin-return-list'
    ),

    # Return details
    path(
        'returns/<int:return_id>/',
        AdminReturnDetailAPIView.as_view(),
        name='admin-return-detail'
    ),

    # Approve / Reject
    path(
        'returns/<int:return_id>/status/',
        AdminReturnStatusUpdateAPIView.as_view(),
        name='admin-return-status-update'
    ),

]
