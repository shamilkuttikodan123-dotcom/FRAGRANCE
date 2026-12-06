
from rest_framework import serializers
from django.db.models import Avg, Count

from .models import ProductReview
from admin_side.products.models import Product
from user_side.checkout.models import OrderItem


class ProductReviewSerializer(serializers.ModelSerializer):

    user = serializers.PrimaryKeyRelatedField(read_only=True)


    product = serializers.PrimaryKeyRelatedField(
        queryset=Product.objects.all()
    )

    class Meta:
        model = ProductReview
        fields = [
            'id',
            'user',
            'product',
            'rating',
            'review',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'user',
            'created_at',
            'updated_at',
        ]

    def validate_rating(self, value):

        if value < 1 or value > 5:
            raise serializers.ValidationError(
                "Rating must be between 1 and 5."
            )

        return value

    def validate_review(self, value):

        if not value or not value.strip():
            raise serializers.ValidationError(
                "Review cannot be empty."
            )

        return value.strip()

    def validate(self, attrs):

        request = self.context.get('request')

        if not request or not request.user.is_authenticated:
            raise serializers.ValidationError(
                "Authentication is required."
            )

        # CREATE REVIEW VALIDATION

        if self.instance is None:

            product = attrs.get('product')

            if not product:
                raise serializers.ValidationError({
                    'product': 'Product is required.'
                })

            # Check whether user purchased the product
            eligible_order = OrderItem.objects.filter(
                order__user=request.user,
                product=product,
                status__in=['Delivered', 'Returned']
            ).exists()

            if not eligible_order:
                raise serializers.ValidationError(
                    "You can review only products that are delivered or returned."
                )

            # Prevent duplicate reviews
            existing_review = ProductReview.objects.filter(
                user=request.user,
                product=product
            ).exists()

            if existing_review:
                raise serializers.ValidationError(
                    "You have already reviewed this product. You can edit your existing review."
                )

        # UPDATE REVIEW VALIDATION

        else:

            if self.instance.user_id != request.user.id:
                raise serializers.ValidationError(
                    "You cannot edit another user's review."
                )

        return attrs

    def create(self, validated_data):

        request = self.context.get('request')

        return ProductReview.objects.create(
            user=request.user,
            **validated_data
        )

    def update(self, instance, validated_data):

        # User can update only rating and review.
        # Review status cannot be changed by user.

        instance.rating = validated_data.get(
            'rating',
            instance.rating
        )

        instance.review = validated_data.get(
            'review',
            instance.review
        )

        instance.save()

        return instance




class ProductReviewListSerializer(serializers.ModelSerializer):

    user_name = serializers.CharField(
        source='user.full_name',
        read_only=True
    )

    user_email = serializers.EmailField(
        source='user.email',
        read_only=True
    )

    is_blocked = serializers.SerializerMethodField()


    user_profile_picture = serializers.CharField(
        source='user.profile_picture',
        read_only=True
    )

    is_verified_purchase = serializers.SerializerMethodField()
    is_own_review = serializers.SerializerMethodField()

    class Meta:
        model = ProductReview
        fields = [
            'id',
            'user_name',
            'user_email',
            'user_profile_picture',
            'product',
            'rating',
            'review',
            'is_verified_purchase',
            'is_own_review',
            'is_blocked',
            'created_at',
            'updated_at',
        ]

        read_only_fields = fields

    def get_is_verified_purchase(self, obj):

        return OrderItem.objects.filter(
            order__user=obj.user,
            product=obj.product,
            status__in=['Delivered', 'Returned']
        ).exists()

    def get_is_own_review(self, obj):

        request = self.context.get('request')

        return (
            request
            and request.user.is_authenticated
            and request.user.id == obj.user_id
        )

    def get_is_blocked(self, obj):

        request = self.context.get('request')

        if (
            request
            and request.user.is_authenticated
            and request.user.id == obj.user_id
        ):
            return obj.is_blocked

        return None



class ProductRatingSerializer(serializers.Serializer):

    average_rating = serializers.FloatField()

    total_reviews = serializers.IntegerField()

    five_star = serializers.IntegerField()
    four_star = serializers.IntegerField()
    three_star = serializers.IntegerField()
    two_star = serializers.IntegerField()
    one_star = serializers.IntegerField()
