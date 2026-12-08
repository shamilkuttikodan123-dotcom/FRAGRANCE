from rest_framework import serializers
from decimal import Decimal

from .models import Order, OrderAddress, OrderItem

from user_side.cart.models import Cart, CartItem
from user_side.Address_book.models import Address

from admin_side.products.models import Product, ProductSize
from collections import defaultdict
import re
from .coupons_utils import (
    get_applied_coupon_discount,
    CouponError
)
# ADDRESS SERIALIZER - SAVED ADDRESSES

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


# SHIPPING ADDRESS INPUT SERIALIZER

class ShippingAddressInputSerializer(serializers.Serializer):

    full_name = serializers.CharField(max_length=150)

    address_nickname = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
        default=''
    )
    phone_number = serializers.CharField(max_length=20)

    street_address = serializers.CharField(max_length=255)

    city = serializers.CharField(max_length=100)

    postal_code = serializers.CharField(max_length=20)

    country = serializers.CharField(
        max_length=100,
        default='India'
    )

   

    def validate_full_name(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Full name is required."
            )

        if not re.fullmatch(r'[A-Za-z ]+', value):
            raise serializers.ValidationError(
                "Full name must contain only letters and spaces."
            )

        if len(value) < 3:
            raise serializers.ValidationError(
                "Full name must contain at least 3 characters."
            )

        return value

  

    def validate_address_nickname(self, value):

        value = value.strip()

        if not value:
            return ''

        if not re.fullmatch(r'[A-Za-z ]+', value):
            raise serializers.ValidationError(
                "Address nickname must contain only letters and spaces."
            )

        if len(value) < 3:
            raise serializers.ValidationError(
                "Address nickname must contain at least 3 characters."
            )

        return value
    

    def validate_street_address(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Street address is required."
            )

        if not re.fullmatch(r'[A-Za-z0-9 ,./#-]+', value):
            raise serializers.ValidationError(
                "Street address contains invalid characters."
            )

        if len(value) < 5:
            raise serializers.ValidationError(
                "Please enter a valid street address."
            )

        return value


    def validate_city(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "City is required."
            )

        if not re.fullmatch(r'[A-Za-z ]+', value):
            raise serializers.ValidationError(
                "City must contain only letters and spaces."
            )

        return value



    def validate_postal_code(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Postal code is required."
            )

        if not re.fullmatch(r'[0-9]{3,10}', value):
            raise serializers.ValidationError(
                "Please enter a valid postal code."
            )

        return value



    def validate_country(self, value):

        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Country is required."
            )

        if not re.fullmatch(r'[A-Za-z ]+', value):
            raise serializers.ValidationError(
                "Country must contain only letters and spaces."
            )

        return value



    def validate_phone_number(self, value):

        value = value.strip()

        if not re.fullmatch(r'[0-9]{10}', value):
            raise serializers.ValidationError(
                "Phone number must contain exactly 10 digits."
            )

        return value

    
# CHECKOUT PRODUCT SERIALIZER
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


# CHECKOUT CART ITEM SERIALIZER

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

  

    def get_product_size(self, obj):

        if not obj.product_size:
            return None

        return obj.product_size.size

    # Original Price

    def get_original_price(self, obj):

        if not obj.product_size:
            return Decimal('0.00')

        return obj.product_size.price

    # Discounted Unit Price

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

    # Discount Amount

    def get_discount_amount(self, obj):

        original_price = self.get_original_price(obj)

        discounted_price = self.get_unit_price(obj)

        return (
            (original_price - discounted_price) * obj.quantity
        ).quantize(Decimal('0.01'))

    # Original Item Subtotal

    def get_item_subtotal(self, obj):

        original_price = self.get_original_price(obj)

        return (
            original_price * obj.quantity
        ).quantize(Decimal('0.01'))

    # Final Item Total

    def get_item_total(self, obj):

        return (
            self.get_unit_price(obj) * obj.quantity
        ).quantize(Decimal('0.01'))

    # Available Stock

    def get_available_quantity(self, obj):

        product = obj.product
        product_size = obj.product_size

        if not product or not product_size:
            return 0

        available = min(
            product_size.stock_quantity,
            product.product_total_quantity
        )

        if product.max_purchase_quantity is not None:
            available = min(
                available,
                product.max_purchase_quantity
            )

        return max(available, 0)

    # Out Of Stock Check
    def get_is_out_of_stock(self, obj):

        product = obj.product
        product_size = obj.product_size

        # Product or size deleted
        if not product or not product_size:
            return True

        # Selected size must belong to selected product
        if product_size.product_id != product.id:
            return True

        # Invalid quantity
        if obj.quantity <= 0:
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

        # No variant stock
        if product_size.stock_quantity <= 0:
            return True

        # No total product stock
        if product.product_total_quantity <= 0:
            return True

        # Requested quantity exceeds available quantity
        if obj.quantity > self.get_available_quantity(obj):
            return True

        return False


# CHECKOUT DETAILS SERIALIZER

class CheckoutSerializer(serializers.Serializer):

    addresses = serializers.SerializerMethodField()

    items = serializers.SerializerMethodField()

    subtotal_amount = serializers.SerializerMethodField()

    discount_amount = serializers.SerializerMethodField()

    shipping_fee = serializers.SerializerMethodField()

    total_amount = serializers.SerializerMethodField()

    payment_method = serializers.SerializerMethodField()

    has_unavailable_items = serializers.SerializerMethodField()

    applied_coupon_code = serializers.SerializerMethodField()

    coupon_discount_amount = serializers.SerializerMethodField()

    # -------------------------------------
    # Payment Methods
    # -------------------------------------

    def get_payment_method(self, obj):

        return ['COD', 'RAZORPAY', 'WALLET']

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

        cart_items = list(self.get_cart_items(obj))

        serializer = CheckoutCartItemSerializer()

        # Check individual item availability
        if any(
            serializer.get_is_out_of_stock(item)
            for item in cart_items
        ):
            return True

        # Check combined product quantity
        product_quantities = defaultdict(int)

        for item in cart_items:

            product_quantities[item.product_id] += item.quantity

        for product_id, total_quantity in product_quantities.items():

            product = next(
                (
                    item.product
                    for item in cart_items
                    if item.product_id == product_id
                ),
                None
            )

            if not product:
                return True

            max_quantity = product.max_purchase_quantity

            if (
                max_quantity is not None
                and total_quantity > max_quantity
            ):
                return True

            if total_quantity > product.product_total_quantity:
                return True

        return False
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


        # -------------------------------------
    # Coupon Details
    # -------------------------------------

    def get_coupon_details(self, obj):

        subtotal = self.get_subtotal_amount(obj)

        product_discount = self.get_discount_amount(obj)

        eligible_amount = (
            subtotal - product_discount
        ).quantize(Decimal('0.01'))

        try:

            coupon, coupon_discount = get_applied_coupon_discount(
                obj.user,
                eligible_amount
            )

            return coupon, coupon_discount

        except CouponError:

            return None, Decimal('0.00')

    def get_applied_coupon_code(self, obj):

        coupon, discount = self.get_coupon_details(obj)

        return coupon.coupon_code if coupon else None

    def get_coupon_discount_amount(self, obj):

        coupon, discount = self.get_coupon_details(obj)

        return discount

    def get_shipping_fee(self, obj):

        # Free shipping for now.
        return Decimal('0.00')

    # -------------------------------------
    # Final Amount
    # -------------------------------------

        # -------------------------------------
    # Final Amount
    # -------------------------------------

    def get_total_amount(self, obj):

        subtotal = self.get_subtotal_amount(obj)

        product_discount = self.get_discount_amount(obj)

        shipping = self.get_shipping_fee(obj)

        coupon_discount = self.get_coupon_discount_amount(obj)

        return (
            subtotal
            - product_discount
            - coupon_discount
            + shipping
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
        choices=['COD', 'RAZORPAY', 'WALLET']
    )

    def validate(self, attrs):

        request = self.context.get('request')

        address_id = attrs.get('address_id')
        shipping_address = attrs.get('shipping_address')

        if not address_id and not shipping_address:
            raise serializers.ValidationError({
                'shipping_address': (
                    'Please select or enter a delivery address.'
                )
            })

        if address_id and not shipping_address:

            if not Address.objects.filter(
                id=address_id,
                user=request.user
            ).exists():

                raise serializers.ValidationError({
                    'address_id': 'Invalid delivery address.'
                })

        return attrs


# =========================================
# RAZORPAY PAYMENT VERIFICATION SERIALIZER
# =========================================

class RazorpayPaymentVerificationSerializer(serializers.Serializer):

    order_id = serializers.IntegerField()

    razorpay_order_id = serializers.CharField(
        max_length=100
    )

    razorpay_payment_id = serializers.CharField(
        max_length=100
    )

    razorpay_signature = serializers.CharField(
        max_length=255
    )





