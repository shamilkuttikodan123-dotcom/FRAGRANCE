from rest_framework import serializers
from admin_side.products.models import Product,ProductImage,ProductSize
from decimal import Decimal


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

    is_category_offer_active = serializers.SerializerMethodField()

    category_offer_percentage = serializers.SerializerMethodField()

    discount_percentage = serializers.DecimalField(
    max_digits=5,
    decimal_places=2,
    read_only=True
)

    
    def get_is_category_offer_active(self, obj):
        return (
            obj.category.status == 'Active'
            and obj.category.is_category_offer_active
        )


    def get_category_offer_percentage(self, obj):

        return get_active_category_offer_percentage(obj)


   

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
            'is_category_offer_active',
            'category_offer_percentage',
            'discount_percentage',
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
    is_category_offer_active = serializers.SerializerMethodField()

    category_offer_percentage = serializers.SerializerMethodField()



    discount_percentage = serializers.DecimalField(
        max_digits=5,
        decimal_places=2,
        read_only=True
    )

    def get_is_category_offer_active(self, obj):
        return (
            obj.category.status == 'Active'
            and obj.category.is_category_offer_active
        )


    def get_category_offer_percentage(self, obj):

        return get_active_category_offer_percentage(obj)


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
            'is_category_offer_active',
            'category_offer_percentage',
            'discount_percentage',
        ]






def get_active_category_offer_percentage(product):

    category = product.category

    if (
        category.status == 'Active'
        and category.is_category_offer_active
    ):
        return Decimal(str(
            category.category_offer_percentage or 0
        ))

    return Decimal('0.00')


