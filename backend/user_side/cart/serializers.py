
from rest_framework import serializers
from .models import Cart, CartItem


class CartItemSerializer(serializers.ModelSerializer):

    product_name = serializers.CharField(
        source='product.product_name',
        read_only=True
    )

    product_size_name = serializers.CharField(
        source='product_size.size',
        read_only=True
    )

    price = serializers.DecimalField(
        source='product_size.price',
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    stock_quantity = serializers.IntegerField(
        source='product_size.stock_quantity',
        read_only=True
    )

    image_url = serializers.SerializerMethodField()
    is_out_of_stock = serializers.SerializerMethodField()
    is_quantity_exceeded = serializers.SerializerMethodField()
    is_product_unavailable = serializers.SerializerMethodField()

    class Meta:
        model = CartItem

        fields = [
            'id',
            'product',
            'product_name',
            'product_size',
            'product_size_name',
            'price',
            'image_url',
            'quantity',
            'stock_quantity',
            'is_out_of_stock',
            'is_quantity_exceeded',
            'is_product_unavailable',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'quantity',
            'stock_quantity',
            'is_out_of_stock',
            'is_quantity_exceeded',
            'created_at',
            'updated_at',
        ]

    def get_is_out_of_stock(self, obj):
        return (
            obj.product_size.stock_quantity <= 0
            or obj.quantity > obj.product_size.stock_quantity
        )

    def get_is_quantity_exceeded(self, obj):
        return obj.quantity > obj.product_size.stock_quantity


    

    def get_image_url(self, obj):

        primary_image = obj.product.images.filter(
            is_primary=True
        ).first()

        if primary_image:
            return primary_image.image_url

        first_image = obj.product.images.first()

        if first_image:
            return first_image.image_url

        return None

    def get_is_product_unavailable(self, obj):

        return (
            not obj.product.is_active
            or obj.product.category.status != 'Active'
            or not obj.product_size.is_active
        )


    


    


class CartSerializer(serializers.ModelSerializer):

    items = CartItemSerializer(
        many=True,
        read_only=True
    )

    total_items = serializers.SerializerMethodField()

    class Meta:
        model = Cart

        fields = [
            'id',
            'user',
            'items',
            'total_items',
            'created_at',
            'updated_at',
        ]

        read_only_fields = [
            'id',
            'user',
            'created_at',
            'updated_at',
        ]

    def get_total_items(self, obj):
        return sum(
            item.quantity for item in obj.items.all()
        )
