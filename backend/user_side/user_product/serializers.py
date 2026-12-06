from rest_framework import serializers
from admin_side.products.models import Product,ProductImage,ProductSize


class ProductImageSerializer(serializers.ModelSerializer):

    class Meta:
        model = ProductImage
        fields = [
            'id',
            'image_url',
            'is_primary',
        ]


class ProductSizeSerializer(serializers.ModelSerializer):

    class Meta:
        model = ProductSize
        fields = [
            'id',
            'size',
            'price',
            'stock_quantity',
            'is_primary',  
            'is_active',
        ]


class UserProductSerializer(serializers.ModelSerializer):

    category_name = serializers.CharField(
        source='category.category_name',
        read_only=True
    )

    images = ProductImageSerializer(
        many=True,
        read_only=True
    )

    sizes = ProductSizeSerializer(
        many=True,
        read_only=True
    )

    average_rating = serializers.FloatField(
    read_only=True,
    allow_null=True
    )

    total_reviews = serializers.IntegerField(
        read_only=True
    )

    class Meta:
        model = Product

        fields = [
            'id',
            'product_name',
            'description',
            'category',
            'category_name',
            'is_product_offer_active',
            'product_offer_percentage',
            'product_total_quantity',
            'max_purchase_quantity', 
            'status',
            'images',
            'sizes',
            'average_rating',
            'total_reviews',
            'created_at',
        ]






class UserProductDetailSerializer(serializers.ModelSerializer):

    category_name = serializers.CharField(
        source='category.category_name',
        read_only=True
    )

    images = ProductImageSerializer(
        many=True,
        read_only=True
    )

    sizes = ProductSizeSerializer(
        many=True,
        read_only=True
    )

    average_rating = serializers.FloatField(
    read_only=True,
    allow_null=True
    )

    total_reviews = serializers.IntegerField(
        read_only=True
    )

    class Meta:
        model = Product

        fields = [
            'id',
            'product_name',
            'description',
            'category',
            'category_name',
            'is_product_offer_active',
            'product_offer_percentage',
            'product_total_quantity',
            'max_purchase_quantity',
            'status',
            'images',
            'sizes',
            'average_rating',
            'total_reviews',
            'created_at',
        ]
