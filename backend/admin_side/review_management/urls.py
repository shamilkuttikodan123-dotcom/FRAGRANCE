from django.urls import path
from .views import AdminProductReviewListView,AdminReviewStatusUpdateView

urlpatterns = [
    path(
        'reviews/',
        AdminProductReviewListView.as_view(),
        name='admin-review-list'
    ),


    path(
        'reviews/<int:review_id>/status/',
        AdminReviewStatusUpdateView.as_view(),
        name='admin-review-status-update'
    ),
]