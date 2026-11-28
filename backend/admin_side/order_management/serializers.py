
from django.contrib.auth import get_user_model
from django.db import transaction

from rest_framework import serializers

from user_side.checkout.models import (
    Order,
    OrderAddress,
    OrderItem,
    Payment,
    OrderStatusHistory,
    OrderCancellation,
)


User = get_user_model()


# =========================================
# 1. ADMIN CUSTOMER SERIALIZER
# =========================================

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


# =========================================
# 2. ADMIN ORDER ADDRESS SERIALIZER
# =========================================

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


# =========================================
# 3. ADMIN ORDER ITEM SERIALIZER
# =========================================

class AdminOrderItemSerializer(serializers.ModelSerializer):

    class Meta:
        model = OrderItem

        fields = [
            'id',
            'product',
            'product_name',
            'product_size',
            'product_size_value',
            'quantity',
            'unit_price',
            'subtotal',
            'status',
            'created_at',
        ]

        read_only_fields = fields


# =========================================
# 4. ADMIN PAYMENT SERIALIZER
# =========================================

class AdminPaymentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Payment

        fields = [
            'id',
            'payment_method',
            'transaction_id',
            'amount',
            'payment_status',
            'payment_date',
            'created_at',
            'updated_at',
        ]

        read_only_fields = fields


# =========================================
# 5. ADMIN ORDER STATUS HISTORY SERIALIZER
# =========================================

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


# =========================================
# 6. ADMIN ORDER CANCELLATION SERIALIZER
# =========================================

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


# =========================================
# 7. ADMIN ORDER LIST SERIALIZER
# =========================================

class AdminOrderListSerializer(serializers.ModelSerializer):

    user = AdminOrderUserSerializer(
        read_only=True
    )

    class Meta:
        model = Order

        fields = [
            'id',
            'order_number',
            'user',
            'created_at',
            'total_amount',
            'payment_method',
            'payment_status',
            'order_status',
        ]

        read_only_fields = fields


# =========================================
# 8. ADMIN ORDER DETAIL SERIALIZER
# =========================================

class AdminOrderDetailSerializer(serializers.ModelSerializer):

    user = AdminOrderUserSerializer(
        read_only=True
    )

    shipping_address = AdminOrderAddressSerializer(
        read_only=True
    )

    items = AdminOrderItemSerializer(
        many=True,
        read_only=True
    )

    payments = AdminPaymentSerializer(
        many=True,
        read_only=True
    )

    status_history = AdminOrderStatusHistorySerializer(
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

            # Customer details
            'user',

            # Amount details
            'subtotal_amount',
            'shipping_fee',
            'discount_amount',
            'wallet_deduction',
            'total_amount',

            # Payment details
            'payment_method',
            'payment_status',

            # Order status
            'order_status',

            # Shipping address
            'shipping_address',

            # Related information
            'items',
            'payments',
            'status_history',
            'cancellations',

            # Timestamps
            'created_at',
            'updated_at',
        ]

        read_only_fields = fields

# =========================================
# 9. ADMIN ORDER STATUS UPDATE SERIALIZER
# =========================================

class AdminOrderStatusUpdateSerializer(serializers.ModelSerializer):

    class Meta:
        model = Order
        fields = ['order_status']

    def validate_order_status(self, value):

        instance = self.instance

        # Cancellation must use the dedicated cancellation API
        if value == 'Cancelled':
            raise serializers.ValidationError(
                'Use the order cancellation option to cancel an order.'
            )

        # Only allow the immediate next status
        next_status = {
            'Pending': 'Processing',
            'Processing': 'Shipped',
            'Shipped': 'Delivered',
        }

        expected_status = next_status.get(instance.order_status)

        if expected_status is None:
            raise serializers.ValidationError(
                'This order cannot be moved to another status.'
            )

        if value != expected_status:
            raise serializers.ValidationError(
                f'Next allowed status is {expected_status}.'
            )

        return value

    @transaction.atomic
    def update(self, instance, validated_data):

        new_status = validated_data['order_status']
        old_status = instance.order_status

        if old_status == new_status:
            return instance

        instance.order_status = new_status

        update_fields = [
            'order_status',
            'updated_at',
        ]

        # COD order delivered → payment becomes Paid
        if (
            new_status == 'Delivered'
            and instance.payment_method == 'COD'
        ):
            instance.payment_status = 'Paid'
            update_fields.append('payment_status')

            Payment.objects.filter(
                order=instance,
                payment_method='COD'
            ).update(
                payment_status='Paid',
                amount=instance.total_amount
            )

        instance.save(update_fields=update_fields)

        # History only when the actual order status changes
        OrderStatusHistory.objects.create(
            order=instance,
            status=new_status,
            notes=f'Status changed from {old_status} to {new_status}.'
        )

        return instance
# =========================================
# 10. ADMIN ORDER CANCELLATION INPUT SERIALIZER
# =========================================

class AdminOrderCancellationCreateSerializer(serializers.Serializer):

    order_item_id = serializers.IntegerField(
        required=False,
        allow_null=True
    )

    reason = serializers.CharField(
        required=True,
        allow_blank=False
    )
