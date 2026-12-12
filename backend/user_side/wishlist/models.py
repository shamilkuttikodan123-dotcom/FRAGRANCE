
from django.db import models
from django.conf import settings


class Wishlist(models.Model):

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="wishlist"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "wishlists"

    def __str__(self):
        return f"Wishlist - {self.user.email}"


class WishlistItem(models.Model):

    wishlist = models.ForeignKey(
        Wishlist,
        on_delete=models.CASCADE,
        related_name="items"
    )

    product_size = models.ForeignKey(
        "products.ProductSize",
        on_delete=models.CASCADE,
        related_name="wishlist_items"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "wishlist_items"

        constraints = [
            models.UniqueConstraint(
                fields=["wishlist", "product_size"],
                name="unique_wishlist_product_size"
            )
        ]

    def __str__(self):
        return (
            f"{self.product_size.product.product_name} - "
            f"{self.product_size.size} - "
            f"{self.wishlist.user.email}"
        )
