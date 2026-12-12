
from django.db import models
from django.conf import settings
from django.db.models import Q

class Coupon(models.Model):

    class DiscountType(models.TextChoices):
        PERCENTAGE = "percentage", "Percentage"
        FIXED = "fixed", "Fixed Amount"

    class Status(models.TextChoices):
        ACTIVE = "Active", "Active"
        INACTIVE = "Inactive", "Inactive"

    coupon_code = models.CharField(
        max_length=50,
        unique=True
    )

    description = models.TextField(
        blank=True,
        null=True
    )

    discount_type = models.CharField(
        max_length=20,
        choices=DiscountType.choices
    )

    discount_value = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

        # Minimum eligible order amount
    minimum_order_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )

    # Applicable only for percentage coupons
    max_discount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        blank=True,
        null=True
    )

    expiry_date = models.DateTimeField()

    usage_limit = models.PositiveIntegerField(
        blank=True,
        null=True
    )

    used_count = models.PositiveIntegerField(
        default=0
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(minimum_order_amount__gte=0),
                name="coupon_min_order_non_negative"
            ),

            models.CheckConstraint(
                condition=(
                    Q(
                        discount_type="percentage",
                        max_discount__isnull=False,
                        max_discount__gt=0
                    )
                    |
                    Q(
                        discount_type="fixed",
                        max_discount__isnull=True
                    )
                ),
                name="coupon_max_discount_by_type"
            ),
        ]

    def __str__(self):
        return self.coupon_code


class CouponUsage(models.Model):

    coupon = models.ForeignKey(
        Coupon,
        on_delete=models.PROTECT,
        related_name="usages"
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="coupon_usages"
    )

    order = models.ForeignKey(
        "checkout.Order",
        on_delete=models.PROTECT,
        related_name="coupon_usages"
    )

    

    discount_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )



    used_at = models.DateTimeField(
        auto_now_add=True
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["coupon", "user"],
                name="unique_coupon_user_usage"
            )
        ]

    def __str__(self):
        return f"{self.user} - {self.coupon.coupon_code}"


