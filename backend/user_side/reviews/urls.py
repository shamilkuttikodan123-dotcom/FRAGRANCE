
from django.urls import path

from .views import (
    ProductReviewListCreateView,
    ProductReviewUpdateView,
    ProductRatingSummaryView,
    ProductReviewEligibilityView,
    ProductReviewDeleteView
)


urlpatterns = [

    # List reviews and create review
    path(
        'products/<int:product_id>/reviews/',
        ProductReviewListCreateView.as_view(),
        name='product-reviews'
    ),

    # Edit own review
    path(
        'products/reviews/<int:review_id>/edit/',
        ProductReviewUpdateView.as_view(),
        name='edit-review'
    ),

    # Product rating summary
    path(
        'products/<int:product_id>/rating/',
        ProductRatingSummaryView.as_view(),
        name='product-rating-summary'
    ),

    # Check review eligibility
    path(
        'products/<int:product_id>/review-eligibility/',
        ProductReviewEligibilityView.as_view(),
        name='review-eligibility'
    ),

    path(
    'products/reviews/<int:review_id>/delete/',
    ProductReviewDeleteView.as_view(),
    name='delete-product-review'
),

]
