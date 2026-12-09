from django.db import models
import cloudinary.uploader

from django.db import transaction
from rest_framework import serializers
from decimal import Decimal
from django.conf import settings


class Product(models.Model):
    STATUS_CHOICES = [
        ('In Stock', 'In Stock'),
        ('Out of Stock', 'Out of Stock'),
    ]
    category = models.ForeignKey(
            'category.Category',
            on_delete=models.PROTECT,
            related_name='products'
        )
    
    product_name = models.CharField( max_length=255)
    description = models.TextField(blank=True,null=True)
    is_product_offer_active = models.BooleanField(default=False)
    product_total_quantity = models.PositiveIntegerField(default=0)
    max_purchase_quantity = models.PositiveIntegerField(default=5)
    product_offer_percentage = models.DecimalField( max_digits=5, decimal_places=2,default=0.00)
    is_active = models.BooleanField(default=True)
    status = models.CharField(max_length=30,choices=STATUS_CHOICES,default='In Stock')
    created_at = models.DateTimeField(auto_now_add=True )
    updated_at = models.DateTimeField(auto_now=True)


    @property
    def discount_percentage(self):

        product_offer = (
            self.product_offer_percentage
            if self.is_product_offer_active
            else Decimal('0.00')
        )

        category_offer = Decimal('0.00')

        if (
            self.category
            and self.category.status == 'Active'
            and self.category.is_category_offer_active
        ):
            category_offer = (
                self.category.category_offer_percentage
                or Decimal('0.00')
            )

        return max(product_offer, category_offer)

    class Meta:
        db_table = 'products'
        ordering = ['-created_at']

    def __str__(self):
        return self.product_name




class ProductImage(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='images'
    )

    image_url = models.URLField(max_length=500)
    public_id = models.CharField(max_length=255)
    is_primary = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'product_images'

    def __str__(self):
        return f"{self.product.product_name} Image"




class ProductSize(models.Model):

    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='sizes'
    )

    size = models.PositiveIntegerField()

    price = models.DecimalField(max_digits=10,decimal_places=2)

    stock_quantity = models.PositiveIntegerField(default=0)
    is_primary = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'product_sizes'
        ordering = ['size']

        constraints = [
            # Same product cannot have duplicate sizes
            models.UniqueConstraint(
                fields=['product', 'size'],
                name='unique_product_size'
            ),

            # Only one primary variant per product
            models.UniqueConstraint(
                fields=['product'],
                condition=models.Q(is_primary=True),
                name='unique_primary_variant_per_product'
            )
        ]


    def __str__(self):
        return f"{self.product.product_name} - {self.size}ml"