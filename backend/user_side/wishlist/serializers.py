
from rest_framework import serializers
from decimal import Decimal

from .models import Wishlist, WishlistItem

from admin_side.products.models import (
    Product,
    ProductImage,
    ProductSize
)


# Product Image Details
class WishlistProductImageSerializer(serializers.ModelSerializer):

    class Meta:
        model = ProductImage
        fields = [
            "id",
            "image_url",
            "is_primary"
        ]


# Product Size / Variant Details
class WishlistProductSizeSerializer(serializers.ModelSerializer):

    class Meta:
        model = ProductSize
        fields = [
            "id",
            "size",
            "price",
            "stock_quantity",
            "is_primary",
            "is_active"
        ]


# Product Details
class WishlistProductDetailsSerializer(serializers.ModelSerializer):

    category_name = serializers.CharField(
        source="category.category_name",
        read_only=True
    )

    images = WishlistProductImageSerializer(
        many=True,
        read_only=True
    )

    sizes = serializers.SerializerMethodField()

    is_product_unavailable = serializers.SerializerMethodField()

    is_category_offer_active = serializers.SerializerMethodField()

    category_offer_percentage = serializers.SerializerMethodField()

    discount_percentage = serializers.DecimalField(
        max_digits=5,
        decimal_places=2,
        read_only=True
    )

    class Meta:
        model = Product

        fields = [
            "id",
            "product_name",
            "description",
            "category",
            "category_name",
            "is_product_offer_active",
            "product_offer_percentage",
            "product_total_quantity",
            "max_purchase_quantity",
            "is_product_unavailable",
            "is_category_offer_active",
            "category_offer_percentage",
            "discount_percentage",
            "status",
            "images",
            "sizes",
            "created_at"
        ]

    def get_sizes(self, obj):

        active_sizes = [
            size
            for size in obj.sizes.all()
            if size.is_active
        ]

        return WishlistProductSizeSerializer(
            active_sizes,
            many=True
        ).data

    def get_is_product_unavailable(self, obj):

        return (
            not obj.is_active
            or obj.category.status != "Active"
        )

    def get_is_category_offer_active(self, obj):

        return (
            obj.category.status == "Active"
            and obj.category.is_category_offer_active
        )

    def get_category_offer_percentage(self, obj):

        if (
            obj.category.status == "Active"
            and obj.category.is_category_offer_active
        ):
            return (
                obj.category.category_offer_percentage
                or Decimal("0.00")
            )

        return Decimal("0.00")


# Wishlist Item Serializer
class WishlistItemSerializer(serializers.ModelSerializer):

    product_name = serializers.CharField(
        source="product_size.product.product_name",
        read_only=True
    )

    product_size_name = serializers.CharField(
        source="product_size.size",
        read_only=True
    )

    product_price = serializers.DecimalField(
        source="product_size.price",
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    product_image = serializers.SerializerMethodField()

    product_details = WishlistProductDetailsSerializer(
        source="product_size.product",
        read_only=True
    )

    class Meta:
        model = WishlistItem

        fields = [
            "id",
            "product_size",
            "product_name",
            "product_size_name",
            "product_price",
            "product_image",
            "product_details",
            "created_at"
        ]

    def get_product_image(self, obj):

        primary_image = next(
            (
                image
                for image in obj.product_size.product.images.all()
                if image.is_primary
            ),
            None
        )

        if primary_image:
            return primary_image.image_url

        return None


# Complete Wishlist Serializer
class WishlistSerializer(serializers.ModelSerializer):

    items = WishlistItemSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = Wishlist

        fields = [
            "id",
            "items",
            "created_at",
            "updated_at"
        ]


# Add Variant To Wishlist Serializer
class AddToWishlistSerializer(serializers.Serializer):

    product_size_id = serializers.IntegerField()

    def validate_product_size_id(self, value):

        product_size = ProductSize.objects.select_related(
            "product",
            "product__category"
        ).filter(
            id=value
        ).first()

        if not product_size:
            raise serializers.ValidationError(
                "Product variant not found."
            )

        self.context["product_size"] = product_size

        return value
