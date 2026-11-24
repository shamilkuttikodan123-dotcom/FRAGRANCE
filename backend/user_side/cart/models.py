
from django.db import models
from django.conf import settings


class Cart(models.Model):

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='cart'
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'carts'

    def __str__(self):
        return f"Cart - {self.user.email}"


class CartItem(models.Model):

    cart = models.ForeignKey(Cart,on_delete=models.CASCADE,related_name='items')

    product = models.ForeignKey('products.Product', on_delete=models.CASCADE, related_name='cart_items' )

    product_size = models.ForeignKey('products.ProductSize',  on_delete=models.CASCADE,related_name='cart_items')

    quantity = models.PositiveIntegerField(default=1)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'cart_items'

        constraints = [
            models.UniqueConstraint(
                fields=['cart', 'product', 'product_size'],
                name='unique_cart_product_size'
            )
        ]
    def __str__(self):
        return f"{self.product.product_name} - Qty: {self.quantity}"
