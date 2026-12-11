
from django.contrib.auth import get_user_model

from rest_framework import serializers

from user_side.checkout.models import (
    Order,
    OrderAddress,
    OrderItem,
    OrderStatusHistory,
    OrderCancellation,
    ReturnRequest,
)


User = get_user_model()


# 1. ADMIN CUSTOMER SERIALIZER

class AdminOrderUserSerializer(serializers.ModelSerializer):

    class Meta:
        model = User

        fields = [
            'id',
            'full_name',
            'email',
            'phone_number',
        ]

        read_only_fields = fields


# 2. ADMIN ORDER ADDRESS SERIALIZER

class AdminOrderAddressSerializer(serializers.ModelSerializer):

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


# 3. ADMIN ORDER STATUS HISTORY SERIALIZER

class AdminOrderStatusHistorySerializer(serializers.ModelSerializer):

    class Meta:
        model = OrderStatusHistory

        fields = [
            'id',
            'status',
            'notes',
            'created_at',
        ]

        read_only_fields = fields


# 4. ADMIN ORDER ITEM SERIALIZER

class AdminOrderItemSerializer(serializers.ModelSerializer):

    status_history = AdminOrderStatusHistorySerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = OrderItem

        fields = [
            'id',
            'product',
            'product_name',
            'product_size',
            'product_size_value',
            'original_unit_price',
            'quantity',
            'unit_price',
            'subtotal',
            'status',
            'status_history',
            'coupon_discount_amount',
            'payment_status',
            'delivered_at',
            'created_at',
        ]

        read_only_fields = fields



# 5. ADMIN ORDER CANCELLATION SERIALIZER

class AdminOrderCancellationSerializer(serializers.ModelSerializer):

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







# ADMIN ORDER RETURN REQUEST SERIALIZER

class AdminOrderReturnRequestSerializer(serializers.ModelSerializer):

    product_name = serializers.CharField(
        source='order_item.product_name',
        read_only=True
    )

    class Meta:
        model = ReturnRequest

        fields = [
            'id',
            'order_item',
            'product_name',
            'user',
            'reason',
            'additional_comments',
            'quantity',
            'return_status',
            'requested_at',
            'approved_at',
        ]

        read_only_fields = fields

# 6. ADMIN ORDER LIST SERIALIZER

class AdminOrderListSerializer(serializers.ModelSerializer):

    user = AdminOrderUserSerializer(read_only=True)

    class Meta:
        model = Order

        fields = [
            'id',
            'order_number',
            'user',
            'created_at',
            'wallet_deduction',
            'total_amount',
            'payment_method',
            'payment_status',
            'order_status',
        ]

        read_only_fields = fields


# 7. ADMIN ORDER DETAIL SERIALIZER

class AdminOrderDetailSerializer(serializers.ModelSerializer):

    user = AdminOrderUserSerializer(read_only=True)

    shipping_address = AdminOrderAddressSerializer(
        read_only=True
    )

    items = AdminOrderItemSerializer(
        many=True,
        read_only=True
    )

    return_requests = AdminOrderReturnRequestSerializer(
        many=True,
        read_only=True
    )

    cancellations = AdminOrderCancellationSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = Order

        fields = [
            'id',
            'order_number',
            'user',
            'subtotal_amount',
            'shipping_fee',
            'discount_amount',
            'wallet_deduction',
            'total_amount',
            'payment_method',
            'payment_status',
            'order_status',
            'shipping_address',
            'items',
            'cancellations',
            'return_requests',
            'coupon',
            'coupon_discount_amount',
            'created_at',
            'updated_at',
        ]

        read_only_fields = fields


# 8. ADMIN INDIVIDUAL ITEM STATUS UPDATE

class AdminOrderItemStatusUpdateSerializer(serializers.Serializer):

    order_item_id = serializers.IntegerField(
        required=True
    )

    status = serializers.ChoiceField(
        choices=OrderItem.ITEM_STATUS_CHOICES,
        required=True
    )

    def validate(self, attrs):

        order = self.context['order']

        order_item_id = attrs['order_item_id']
        new_status = attrs['status']

        # =====================================
        # CHECK RAZORPAY PAYMENT STATUS
        # =====================================

        if (
            order.payment_method == 'RAZORPAY'
            and order.payment_status != 'Paid'
        ):

            raise serializers.ValidationError({
                'payment_status': (
                    'This order cannot be processed or delivered '
                    'because the online payment is not completed. '
                    'Please wait until the customer completes payment.'
                )
            })

        # =====================================
        # GET ORDER ITEM
        # =====================================

        order_item = OrderItem.objects.filter(
            id=order_item_id,
            order=order
        ).first()

        if not order_item:

            raise serializers.ValidationError({
                'order_item_id': 'Invalid product for this order.'
            })

        old_status = order_item.status

        # =====================================
        # CHECK SAME STATUS
        # =====================================

        if old_status == new_status:

            raise serializers.ValidationError({
                'status': 'This product already has this status.'
            })

        # =====================================
        # ALLOWED STATUS TRANSITIONS
        # =====================================

        allowed_transitions = {
            'Pending': ['Processing'],
            'Processing': ['Shipped'],
            'Shipped': ['Delivered'],
            'Delivered': [],
            'Cancelled': [],
            'Returned': [],
        }

        allowed_next_statuses = allowed_transitions.get(
            old_status,
            []
        )

        if new_status not in allowed_next_statuses:

            raise serializers.ValidationError({
                'status': (
                    f'Cannot change product status from '
                    f'{old_status} to {new_status}.'
                )
            })

        attrs['order_item'] = order_item

        return attrs

# =========================================
# 9. ADMIN INDIVIDUAL PRODUCT CANCELLATION
# =========================================

class AdminOrderCancellationCreateSerializer(serializers.Serializer):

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

        order_item = OrderItem.objects.filter(
            id=attrs['order_item_id'],
            order=order,
            status__in=[
                'Pending',
                'Processing',
            ]
        ).first()

        if not order_item:

            raise serializers.ValidationError({
                'order_item_id': (
                    'This product is not eligible for cancellation. '
                    'Only Pending or Processing products can be cancelled.'
                )
            })

        already_cancelled = OrderCancellation.objects.filter(
            order=order,
            order_item=order_item
        ).exists()

        if already_cancelled:

            raise serializers.ValidationError({
                'order_item_id': (
                    'This product has already been cancelled.'
                )
            })

        attrs['order_item'] = order_item

        return attrs
