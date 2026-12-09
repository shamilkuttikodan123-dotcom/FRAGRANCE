
from datetime import timedelta

from django.utils import timezone
from decimal import Decimal
from rest_framework import serializers
from decimal import Decimal
from datetime import timedelta
from user_side.checkout.models import (
    Order,
    OrderAddress,
    OrderItem,
    OrderStatusHistory,
    OrderCancellation,
    ReturnRequest,
)


# 1. ORDER ADDRESS SERIALIZER

class UserOrderAddressSerializer(serializers.ModelSerializer):

    class Meta:
        model = OrderAddress

        fields = [
            'id',
            'full_name',
            'address_nickname',
            'phone',
            'street_address',
            'city',
            'postal_code',
            'country',
        ]

        read_only_fields = fields





# 2. ORDER STATUS HISTORY SERIALIZER

class UserOrderStatusHistorySerializer(serializers.ModelSerializer):

    class Meta:
        model = OrderStatusHistory

        fields = [
            'id',
            'status',
            'notes',
            'created_at',
        ]

        read_only_fields = fields


# 2. ORDER ITEM SERIALIZER
class UserOrderItemSerializer(serializers.ModelSerializer):

    product_image = serializers.SerializerMethodField()

    status_history = UserOrderStatusHistorySerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = OrderItem

        fields = [
            'id',
            'product',
            'product_name',
            'product_image',
            'product_size',
            'product_size_value',
            'quantity',
            'unit_price',
            'original_unit_price',
            'subtotal',
            'coupon_discount_amount',


            'status',
            'status_history',

            'payment_status',
            'delivered_at',
            'created_at',
        ]

        read_only_fields = fields

    def get_product_image(self, obj):

        if not obj.product:
            return None

        images = list(obj.product.images.all())

        if not images:
            return None

        primary_image = next(
            (image for image in images if image.is_primary),
            None
        )

        if primary_image:
            return primary_image.image_url

        return images[0].image_url


# 4. CANCELLATION SERIALIZER

class UserOrderCancellationSerializer(serializers.ModelSerializer):

    product_name = serializers.SerializerMethodField()

    class Meta:
        model = OrderCancellation

        fields = [
            'id',
            'order_item',
            'product_name',
            'cancelled_by',
            'reason',
            'cancelled_at',
        ]

        read_only_fields = fields

    def get_product_name(self, obj):

        if obj.order_item:
            return obj.order_item.product_name

        return None


# 5. RETURN REQUEST SERIALIZER

class UserReturnRequestSerializer(serializers.ModelSerializer):

    product_name = serializers.SerializerMethodField()

    class Meta:
        model = ReturnRequest

        fields = [
            'id',
            'order_item',
            'product_name',
            'quantity',
            'reason',
            'additional_comments',
            'return_status',
            'requested_at',
            'approved_at',
        ]

        read_only_fields = fields

    def get_product_name(self, obj):

        if obj.order_item:
            return obj.order_item.product_name

        return None


# 6. ORDER LIST SERIALIZER

class UserOrderListSerializer(serializers.ModelSerializer):

    items = UserOrderItemSerializer(
        many=True,
        read_only=True
    )

    items_count = serializers.SerializerMethodField()

    class Meta:
        model = Order

        fields = [
            'id',
            'order_number',
            'order_status',
            'payment_method',
            'payment_status',
            'subtotal_amount',
            'discount_amount',
            'shipping_fee',
            'total_amount',
            'coupon',
            'coupon_discount_amount',
            'items_count',
            'items',
            'created_at',
        ]

        read_only_fields = fields

    def get_items_count(self, obj):

        return obj.items.count()


# 7. ORDER DETAIL SERIALIZER

class UserOrderDetailSerializer(serializers.ModelSerializer):

    shipping_address = UserOrderAddressSerializer(
        read_only=True
    )

    items = UserOrderItemSerializer(
        many=True,
        read_only=True
    )

   
    cancellations = UserOrderCancellationSerializer(
        many=True,
        read_only=True
    )

    return_requests = UserReturnRequestSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = Order

        fields = [
            'id',
            'order_number',

            # Order amounts
            'subtotal_amount',
            'discount_amount',
            'shipping_fee',
            'wallet_deduction',
            'total_amount',

            # Payment
            'payment_method',
            'payment_status',
            'reservation_status',
            'razorpay_order_id',

            # Automatically calculated order status
            'order_status',

            # Shipping address
            'shipping_address',

            # Order products
            'items',

            # Cancellation details
            'cancellations',

            # Return details
            'return_requests',

            'coupon',
            'coupon_discount_amount',

            # Dates
            'created_at',
            'updated_at',
        ]

        read_only_fields = fields


# 8. INDIVIDUAL PRODUCT CANCELLATION

class UserOrderCancellationCreateSerializer(serializers.Serializer):

    order_item_id = serializers.IntegerField(
        required=True
    )

    reason = serializers.CharField(
        required=True,
        allow_blank=False,
        trim_whitespace=True
    )

    def validate(self, attrs):

        order = self.context['order']

        order_item_id = attrs['order_item_id']

        # CHECK PRODUCT BELONGS TO ORDER
        # AND IS ELIGIBLE FOR CANCELLATION

        order_item = OrderItem.objects.filter(
            id=order_item_id,
            order=order,
            status__in=[
                'Pending',
                'Processing',
            ]
        ).first()

        if not order_item:

            raise serializers.ValidationError({
                'order_item_id': (
                    'Invalid product or product is not eligible '
                    'for cancellation. Only Pending or Processing '
                    'products can be cancelled.'
                )
            })

        # CHECK EXISTING CANCELLATION

        already_cancelled = OrderCancellation.objects.filter(
            order=order,
            order_item=order_item
        ).exists()

        if already_cancelled:

            raise serializers.ValidationError({
                'detail': (
                    'This product has already been cancelled.'
                )
            })

        attrs['order_item'] = order_item

        return attrs

    def create(self, validated_data):

        order = self.context['order']

        return OrderCancellation.objects.create(
            order=order,
            order_item=validated_data['order_item'],
            cancelled_by='Customer',
            reason=validated_data['reason']
        )


# 9. RETURN REQUEST INPUT SERIALIZER

class UserReturnRequestCreateSerializer(serializers.Serializer):

    order_item_id = serializers.IntegerField(
        required=True
    )

    reason = serializers.ChoiceField(
        choices=ReturnRequest.RETURN_REASON_CHOICES,
        required=True
    )

    additional_comments = serializers.CharField(
        required=False,
        allow_blank=True,
        default=''
    )

    def validate(self, attrs):

        order = self.context['order']

        order_item_id = attrs['order_item_id']

        # CHECK PRODUCT BELONGS TO ORDER
        # AND IS DELIVERED

        order_item = OrderItem.objects.filter(
            id=order_item_id,
            order=order,
            status='Delivered'
        ).first()

        if not order_item:

            raise serializers.ValidationError({
                'order_item_id': (
                    'Invalid product or product is not '
                    'eligible for return. Only Delivered '
                    'products can be returned.'
                )
            })

        # CHECK DELIVERY DATE

        delivered_at = order_item.delivered_at

        if not delivered_at:

            raise serializers.ValidationError({
                'detail': (
                    'Delivery date could not be determined '
                    'for this product.'
                )
            })

        # CHECK THREE-DAY RETURN DEADLINE

        return_deadline = delivered_at + timedelta(days=3)

        if timezone.now() > return_deadline:

            raise serializers.ValidationError({
                'detail': (
                    'The return period has expired. '
                    'Returns are allowed only within 3 days '
                    'of product delivery.'
                )
            })

     
        # CHECK ANY EXISTING RETURN REQUEST

        existing_request = order_item.return_requests.exists()

        if existing_request:

            raise serializers.ValidationError({
                'detail': (
                    'A return request has already been submitted '
                    'for this product. You cannot submit another request.'
                )
            })

        attrs['order_item'] = order_item

        return attrs

    
    def create(self, validated_data):

        order = self.context['order']
        order_item = validated_data['order_item']

        refund_amount = (
            order_item.subtotal
            - order_item.coupon_discount_amount
        ).quantize(Decimal('0.01'))

        return ReturnRequest.objects.create(
            order=order,
            order_item=order_item,
            user=self.context['request'].user,
            quantity=order_item.quantity,
            reason=validated_data['reason'],
            additional_comments=validated_data.get(
                'additional_comments',
                ''
            ),
            refund_amount=refund_amount,
            return_status='Requested'
        )

# 10. USER RETURN DETAIL SERIALIZER

class UserReturnDetailSerializer(serializers.ModelSerializer):

    order_number = serializers.CharField(
        source='order.order_number',
        read_only=True
    )

    order_status = serializers.CharField(
        source='order.order_status',
        read_only=True
    )

    order_item = UserOrderItemSerializer(
        read_only=True
    )
    refund_amount = serializers.SerializerMethodField()

    class Meta:
        model = ReturnRequest

        fields = [
            'id',

            # Order details
            'order',
            'order_number',
            'order_status',

            # Product details
            'order_item',

            # Return details
            'quantity',
            'reason',
            'additional_comments',
            'return_status',
            'refund_amount',


            # Dates
            'requested_at',
            'approved_at',
            'created_at',
            'updated_at',
        ]

        read_only_fields = fields
    def get_refund_amount(self, obj):

        order_item = obj.order_item

        subtotal = Decimal(
            str(order_item.subtotal or 0)
        )

        coupon_discount = Decimal(
            str(order_item.coupon_discount_amount or 0)
        )

        return max(
            subtotal - coupon_discount,
            Decimal("0.00")
        ).quantize(Decimal("0.01"))
