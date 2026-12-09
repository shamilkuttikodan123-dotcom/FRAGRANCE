from django.db import models

class Category(models.Model):

    category_name = models.CharField(max_length=100,unique=True)
    description = models.TextField(blank=True,null=True)
    status = models.CharField(max_length=20,default='Active')
    image_url = models.URLField(max_length=500, blank=True, null=True)
    image_public_id = models.CharField(max_length=255,blank=True,null=True)
        # Category Offer
    is_category_offer_active = models.BooleanField(
        default=False
    )

    category_offer_percentage = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0.00
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'categories'
        ordering = ['-created_at']

    def __str__(self):
        return self.category_name