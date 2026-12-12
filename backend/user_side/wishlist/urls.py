
from django.urls import path

from .views import (
    WishlistView,
    AddToWishlistView,
    RemoveFromWishlistView
)

urlpatterns = [
    path("wishlist/", WishlistView.as_view(), name="wishlist"),
    path("wishlist/add/", AddToWishlistView.as_view(), name="add-to-wishlist"),
    path(
        "wishlist/remove/<int:product_size_id>/",
        RemoveFromWishlistView.as_view(),
        name="remove-from-wishlist"
    ),
]