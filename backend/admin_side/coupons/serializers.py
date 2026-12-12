
from django.utils import timezone

from rest_framework import serializers

from .models import Coupon, CouponUsage


class CouponSerializer(serializers.ModelSerializer):

    class Meta:
        model = Coupon

        fields = [
            "id",
            "coupon_code",
            "description",
            "discount_type",
            "discount_value",
            "minimum_order_amount",
            "max_discount",
            "expiry_date",
            "usage_limit",
            "used_count",
            "status",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "used_count",
            "created_at",
            "updated_at",
        ]

    # COUPON CODE VALIDATION
    coupon_code = serializers.CharField(
        max_length=50,
        trim_whitespace=True,
        validators=[]
    )

    def validate_coupon_code(self, value):

        value = value.strip().upper()

        if not value:
            raise serializers.ValidationError(
                "Coupon code is required."
            )

        queryset = Coupon.objects.filter(
            coupon_code__iexact=value
        )

        if self.instance:
            queryset = queryset.exclude(
                pk=self.instance.pk
            )

        if queryset.exists():
            raise serializers.ValidationError(
                "This coupon code already exists."
            )

        return value

    # DISCOUNT VALUE VALIDATION
    def validate_discount_value(self, value):

        if value <= 0:
            raise serializers.ValidationError(
                "Discount value must be greater than zero."
            )

        return value


    # MINIMUM ORDER AMOUNT VALIDATION
    def validate_minimum_order_amount(self, value):

        if value < 0:
            raise serializers.ValidationError(
                "Minimum order amount cannot be negative."
            )

        return value


    # MAXIMUM DISCOUNT VALIDATION
    def validate_max_discount(self, value):

        if value is not None and value <= 0:
            raise serializers.ValidationError(
                "Maximum discount must be greater than zero."
            )

        return value

    # EXPIRY DATE VALIDATION
    def validate_expiry_date(self, value):

        if value <= timezone.now():
            raise serializers.ValidationError(
                "Expiry date must be in the future."
            )

        return value

    # USAGE LIMIT VALIDATION
    def validate_usage_limit(self, value):

        if value is not None and value <= 0:
            raise serializers.ValidationError(
                "Usage limit must be greater than zero."
            )

        return value

    # DESCRIPTION VALIDATION
    def validate_description(self, value):

        return value.strip()

    # OBJECT LEVEL VALIDATION
    def validate(self, attrs):

        discount_type = attrs.get(
            "discount_type",
            getattr(self.instance, "discount_type", None)
        )

        discount_value = attrs.get(
            "discount_value",
            getattr(self.instance, "discount_value", None)
        )
        max_discount = attrs.get(
            "max_discount",
            getattr(self.instance, "max_discount", None)
        )

        expiry_date = attrs.get(
            "expiry_date",
            getattr(self.instance, "expiry_date", None)
        )

        usage_limit = attrs.get(
            "usage_limit",
            getattr(self.instance, "usage_limit", None)
        )

        status = attrs.get(
            "status",
            getattr(self.instance, "status", Coupon.Status.ACTIVE)
        )

        used_count = (
            self.instance.used_count
            if self.instance
            else 0
        )

        # PERCENTAGE DISCOUNT VALIDATION
        if (
            discount_type == Coupon.DiscountType.PERCENTAGE
            and discount_value is not None
            and discount_value > 100
        ):
            raise serializers.ValidationError({
                "discount_value": (
                    "Percentage discount cannot exceed 100%."
                )
            })

        # USAGE LIMIT CANNOT BE LESS THAN USED COUNT
        if (
            usage_limit is not None
            and usage_limit < used_count
        ):
            raise serializers.ValidationError({
                "usage_limit": (
                    f"Usage limit cannot be less than "
                    f"already used count ({used_count})."
                )
            })

        # ACTIVE COUPON MUST NOT BE EXPIRED
        if (
            status == Coupon.Status.ACTIVE
            and expiry_date is not None
            and expiry_date <= timezone.now()
        ):
            raise serializers.ValidationError({
                "status": (
                    "An expired coupon cannot be activated."
                )
            })


        # MAX DISCOUNT REQUIRED FOR PERCENTAGE COUPONS
        if discount_type == Coupon.DiscountType.PERCENTAGE:

            if max_discount is None:
                raise serializers.ValidationError({
                    "max_discount": (
                        "Maximum discount is required for percentage coupons."
                    )
                })

            if max_discount <= 0:
                raise serializers.ValidationError({
                    "max_discount": (
                        "Maximum discount must be greater than zero."
                    )
                })


        # MAX DISCOUNT NOT ALLOWED FOR FIXED COUPONS
        elif discount_type == Coupon.DiscountType.FIXED:

            if max_discount is not None:
                raise serializers.ValidationError({
                    "max_discount": (
                        "Maximum discount is not applicable for fixed coupons."
                    )
                })
        return attrs


# COUPON USAGE SERIALIZER

class CouponUsageSerializer(serializers.ModelSerializer):

    class Meta:
        model = CouponUsage

        fields = [
            "id",
            "coupon",
            "user",
            "order",
            "discount_amount",
            "used_at",
        ]

        read_only_fields = fields
