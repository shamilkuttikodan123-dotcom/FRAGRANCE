from rest_framework import serializers
from decimal import Decimal

from .models import Order, OrderAddress, OrderItem

from user_side.cart.models import Cart, CartItem
from user_side.Address_book.models import Address

from admin_side.products.models import Product, ProductSize
from collections import defaultdict

# =========================================
# ADDRESS SERIALIZER - SAVED ADDRESSES
# =========================================

class CheckoutAddressSerializer(serializers.ModelSerializer):

    class Meta:
        model = Address

        fields = [
            'id',
            'full_name',
            'address_nickname',
            'street_address',
            'city',
            'postal_code',
            'country',
            'phone_number',
            'is_default',
        ]


# =========================================
# SHIPPING ADDRESS INPUT SERIALIZER
# =========================================

class ShippingAddressInputSerializer(serializers.Serializer):

    full_name = serializers.CharField(
        max_length=150
    )

    address_nickname = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
        allow_null=True
    )

    phone_number = serializers.CharField(
        max_length=20
    )

    street_address = serializers.CharField(
        max_length=255
    )

    city = serializers.CharField(
        max_length=100
    )

    postal_code = serializers.CharField(
        max_length=20
    )

    country = serializers.CharField(
        max_length=100,
        required=False,
        default='India'
    )


# =========================================
# CHECKOUT PRODUCT SERIALIZER
# =========================================

class CheckoutProductSerializer(serializers.ModelSerializer):

    product_image = serializers.SerializerMethodField()

    class Meta:
        model = Product

        fields = [
            'id',
            'product_name',
            'product_image',
        ]

    def get_product_image(self, obj):

        image = obj.images.filter(
            is_primary=True
        ).first()

        if not image:
            image = obj.images.first()

        return image.image_url if image else None


# =========================================
# CHECKOUT CART ITEM SERIALIZER
# =========================================

class CheckoutCartItemSerializer(serializers.ModelSerializer):

    product = CheckoutProductSerializer(
        read_only=True
    )

    product_size = serializers.SerializerMethodField()

    original_price = serializers.SerializerMethodField()

    unit_price = serializers.SerializerMethodField()

    discount_amount = serializers.SerializerMethodField()

    item_subtotal = serializers.SerializerMethodField()

    item_total = serializers.SerializerMethodField()

    available_quantity = serializers.SerializerMethodField()

    is_out_of_stock = serializers.SerializerMethodField()

    class Meta:
        model = CartItem

        fields = [
            'id',
            'product',
            'product_size',
            'quantity',
            'original_price',
            'unit_price',
            'discount_amount',
            'item_subtotal',
            'item_total',
            'available_quantity',
            'is_out_of_stock',
        ]

    # -------------------------------------
    # Product Size
    # -------------------------------------

    def get_product_size(self, obj):

        if not obj.product_size:
            return None

        return obj.product_size.size

    # -------------------------------------
    # Original Price
    # -------------------------------------

    def get_original_price(self, obj):

        if not obj.product_size:
            return Decimal('0.00')

        return obj.product_size.price

    # -------------------------------------
    # Discounted Unit Price
    # -------------------------------------

    def get_unit_price(self, obj):

        if not obj.product or not obj.product_size:
            return Decimal('0.00')

        product = obj.product
        original_price = obj.product_size.price

        if product.is_product_offer_active:

            percentage = product.product_offer_percentage

            discount = (
                original_price * percentage
            ) / Decimal('100')

            return (
                original_price - discount
            ).quantize(Decimal('0.01'))

        return original_price.quantize(Decimal('0.01'))

    # -------------------------------------
    # Discount Amount
    # -------------------------------------

    def get_discount_amount(self, obj):

        original_price = self.get_original_price(obj)

        discounted_price = self.get_unit_price(obj)

        return (
            (original_price - discounted_price) * obj.quantity
        ).quantize(Decimal('0.01'))

    # -------------------------------------
    # Original Item Subtotal
    # -------------------------------------

    def get_item_subtotal(self, obj):

        original_price = self.get_original_price(obj)

        return (
            original_price * obj.quantity
        ).quantize(Decimal('0.01'))

    # -------------------------------------
    # Final Item Total
    # -------------------------------------

    def get_item_total(self, obj):

        return (
            self.get_unit_price(obj) * obj.quantity
        ).quantize(Decimal('0.01'))

    # -------------------------------------
    # Available Stock
    # -------------------------------------

    def get_available_quantity(self, obj):

        product = obj.product
        product_size = obj.product_size

        if not product or not product_size:
            return 0

        stock = product_size.stock_quantity

        if product.max_purchase_quantity is None:
            return stock

        return min(
            stock,
            product.max_purchase_quantity
        )

    # -------------------------------------
    # Out Of Stock Check
    # -------------------------------------

    def get_is_out_of_stock(self, obj):

        product = obj.product
        product_size = obj.product_size

        # Product or size deleted
        if not product or not product_size:
            return True

        # Product inactive
        if not product.is_active:
            return True

        # Category unavailable
        if not product.category:
            return True

        if product.category.status != 'Active':
            return True

        # Product size inactive
        if not product_size.is_active:
            return True

        # No stock
        if product_size.stock_quantity <= 0:
            return True

        # Requested quantity exceeds available stock
        if obj.quantity > self.get_available_quantity(obj):
            return True

        return False


# =========================================
# CHECKOUT DETAILS SERIALIZER
# =========================================

class CheckoutSerializer(serializers.Serializer):

    addresses = serializers.SerializerMethodField()

    items = serializers.SerializerMethodField()

    subtotal_amount = serializers.SerializerMethodField()

    discount_amount = serializers.SerializerMethodField()

    shipping_fee = serializers.SerializerMethodField()

    total_amount = serializers.SerializerMethodField()

    payment_method = serializers.SerializerMethodField()

    has_unavailable_items = serializers.SerializerMethodField()

    # -------------------------------------
    # Payment Methods
    # -------------------------------------

    def get_payment_method(self, obj):

        # Online payment integration will be added later.
        return ['COD']

    # -------------------------------------
    # User Addresses
    # -------------------------------------

    def get_addresses(self, obj):

        request = self.context.get('request')

        addresses = Address.objects.filter(
            user=request.user
        ).order_by(
            '-is_default',
            '-created_at'
        )

        return CheckoutAddressSerializer(
            addresses,
            many=True
        ).data

    # -------------------------------------
    # Cart Items Queryset
    # -------------------------------------

    def get_cart_items(self, obj):

        return obj.items.select_related(
            'product',
            'product_size',
            'product__category'
        ).prefetch_related(
            'product__images'
        )

    # -------------------------------------
    # Cart Items
    # -------------------------------------

    def get_items(self, obj):

        cart_items = self.get_cart_items(obj)

        return CheckoutCartItemSerializer(
            cart_items,
            many=True
        ).data

    # -------------------------------------
    # Check Unavailable Items
    # -------------------------------------

    def get_has_unavailable_items(self, obj):

        serializer = CheckoutCartItemSerializer()

        return any(
            serializer.get_is_out_of_stock(item)
            for item in self.get_cart_items(obj)
        )

    # -------------------------------------
    # Get Available Cart Items
    # -------------------------------------

    def get_available_items(self, obj):

        cart_items = self.get_cart_items(obj)

        serializer = CheckoutCartItemSerializer()

        return [
            item
            for item in cart_items
            if not serializer.get_is_out_of_stock(item)
        ]

    # -------------------------------------
    # Subtotal Before Discount
    # -------------------------------------

    def get_subtotal_amount(self, obj):

        serializer = CheckoutCartItemSerializer()

        total = sum(
            (
                serializer.get_item_subtotal(item)
                for item in self.get_available_items(obj)
            ),
            Decimal('0.00')
        )

        return total.quantize(Decimal('0.01'))

    # -------------------------------------
    # Total Discount
    # -------------------------------------

    def get_discount_amount(self, obj):

        serializer = CheckoutCartItemSerializer()

        total = sum(
            (
                serializer.get_discount_amount(item)
                for item in self.get_available_items(obj)
            ),
            Decimal('0.00')
        )

        return total.quantize(Decimal('0.01'))

    # -------------------------------------
    # Shipping Fee
    # -------------------------------------

    def get_shipping_fee(self, obj):

        # Free shipping for now.
        return Decimal('0.00')

    # -------------------------------------
    # Final Amount
    # -------------------------------------

    def get_total_amount(self, obj):

        subtotal = self.get_subtotal_amount(obj)

        discount = self.get_discount_amount(obj)

        shipping = self.get_shipping_fee(obj)

        return (
            subtotal - discount + shipping
        ).quantize(Decimal('0.01'))


# =========================================
# PLACE ORDER INPUT SERIALIZER
# =========================================

class PlaceOrderSerializer(serializers.Serializer):

    address_id = serializers.IntegerField(
        required=False,
        allow_null=True
    )

    shipping_address = ShippingAddressInputSerializer(
        required=False
    )

    payment_method = serializers.ChoiceField(
        choices=['COD']
    )

    def validate(self, attrs):

        request = self.context.get('request')

        address_id = attrs.get('address_id')

        shipping_address = attrs.get('shipping_address')

        # ---------------------------------
        # 1. Address Validation
        # ---------------------------------

        if not address_id and not shipping_address:

            raise serializers.ValidationError({
                'shipping_address': (
                    'Please select or enter a delivery address.'
                )
            })

        if address_id:

            try:

                Address.objects.get(
                    id=address_id,
                    user=request.user
                )

            except Address.DoesNotExist:

                raise serializers.ValidationError({
                    'address_id': 'Invalid delivery address.'
                })

        # ---------------------------------
        # 2. Get User Cart
        # ---------------------------------

        try:

            cart = Cart.objects.get(
                user=request.user
            )

        except Cart.DoesNotExist:

            raise serializers.ValidationError({
                'cart': 'Your cart is empty.'
            })

        cart_items = list(
            cart.items.select_related(
                'product',
                'product_size',
                'product__category'
            )
        )

        if not cart_items:

            raise serializers.ValidationError({
                'cart': 'Your cart is empty.'
            })

        errors = []

        # ---------------------------------
        # 3. Validate Each Cart Item
        # ---------------------------------

        for item in cart_items:

            product = item.product

            product_size = item.product_size

            # Product or size deleted
            if not product or not product_size:

                errors.append(
                    'A product in your cart is no longer available. '
                    'Please remove it and try again.'
                )

                continue

            # Product inactive
            if not product.is_active:

                errors.append(
                    f'{product.product_name} is unavailable.'
                )

                continue

            # Category unavailable
            if (
                not product.category
                or product.category.status != 'Active'
            ):

                errors.append(
                    f'{product.product_name} category is unavailable.'
                )

                continue

            # Product size inactive
            if not product_size.is_active:

                errors.append(
                    f'{product.product_name} selected size is unavailable.'
                )

                continue

            # Quantity must be positive
            if item.quantity <= 0:

                errors.append(
                    f'Invalid quantity for {product.product_name}.'
                )

                continue

            # Product size must belong to selected product
            if product_size.product_id != product.id:

                errors.append(
                    f'Invalid size selected for {product.product_name}.'
                )

                continue

        if errors:

            raise serializers.ValidationError({
                'stock_errors': errors
            })

        # ---------------------------------
        # 4. Calculate Combined Quantities
        # ---------------------------------

        size_stock_deductions = defaultdict(int)

        product_stock_deductions = defaultdict(int)

        for item in cart_items:

            size_stock_deductions[item.product_size_id] += (
                item.quantity
            )

            product_stock_deductions[item.product_id] += (
                item.quantity
            )

        # ---------------------------------
        # 5. Validate Combined Variant Stock
        # ---------------------------------

        for size_id, total_quantity in size_stock_deductions.items():

            product_size = ProductSize.objects.get(
                id=size_id
            )

            if total_quantity > product_size.stock_quantity:

                errors.append(
                    f'Insufficient stock for {product_size.size} size. '
                    f'Available stock: {product_size.stock_quantity}.'
                )

        # ---------------------------------
        # 6. Validate Maximum Purchase Quantity
        # ---------------------------------

        for product_id, total_quantity in product_stock_deductions.items():

            product = Product.objects.get(
                id=product_id
            )

            if product.max_purchase_quantity is not None:

                if total_quantity > product.max_purchase_quantity:

                    errors.append(
                        f'Maximum purchase quantity for '
                        f'{product.product_name} is '
                        f'{product.max_purchase_quantity}.'
                    )

        # ---------------------------------
        # 7. Validate Total Product Stock
        # ---------------------------------

        for product_id, total_quantity in product_stock_deductions.items():

            product = Product.objects.get(
                id=product_id
            )

            if total_quantity > product.product_total_quantity:

                errors.append(
                    f'Insufficient stock for {product.product_name}. '
                    f'Available stock: {product.product_total_quantity}.'
                )

        # ---------------------------------
        # 8. Return Validation Errors
        # ---------------------------------

        if errors:

            raise serializers.ValidationError({
                'stock_errors': errors
            })

        return attrs