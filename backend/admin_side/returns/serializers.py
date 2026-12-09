
from django.contrib.auth import get_user_model

from rest_framework import serializers
from decimal import Decimal
from user_side.checkout.models import (
    ReturnRequest,
    OrderItem,
    OrderAddress,
)

from django.utils import timezone
User = get_user_model()


# 1. ADMIN RETURN CUSTOMER SERIALIZER

class AdminReturnUserSerializer(serializers.ModelSerializer):

    class Meta:
        model = User

        fields = [
            'id',
            'full_name',
            'email',
            'phone_number',
        ]

        read_only_fields = fields



# ADMIN RETURN SHIPPING ADDRESS SERIALIZER
class AdminReturnShippingAddressSerializer(serializers.ModelSerializer):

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
            'created_at',
        ]

        read_only_fields = fields

# 2. ADMIN RETURN ORDER ITEM SERIALIZER

class AdminReturnOrderItemSerializer(serializers.ModelSerializer):

    product_image = serializers.SerializerMethodField()
    refund_amount = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem

        fields = [
            'id',
            'product_name',
            'product_size_value',
            'product_image',
            'quantity',
            'unit_price',
            'coupon_discount_amount',
            'subtotal',
            'refund_amount',
            'status',
            'delivered_at',
        ]

        read_only_fields = fields

    def get_product_image(self, obj):

        if not obj.product_id:
            return None

        images = obj.product.images.all()

        primary_image = images.filter(
            is_primary=True
        ).first()

        if primary_image:
            return primary_image.image_url

        first_image = images.first()

        return (
            first_image.image_url
            if first_image
            else None
        )

    def get_refund_amount(self, obj):

        subtotal = Decimal(str(obj.subtotal or 0))

        coupon_discount = Decimal(
            str(obj.coupon_discount_amount or 0)
        )

        return max(
            subtotal - coupon_discount,
            Decimal("0.00")
        ).quantize(Decimal("0.01"))


# 3. ADMIN RETURN LIST SERIALIZER

class AdminReturnListSerializer(serializers.ModelSerializer):

    user = AdminReturnUserSerializer(
        read_only=True
    )

    order_number = serializers.CharField(
        source='order.order_number',
        read_only=True
    )

    order_item = AdminReturnOrderItemSerializer(
        read_only=True
    )

    class Meta:
        model = ReturnRequest

        fields = [
            'id',

            # Order details
            'order',
            'order_number',

            # Customer details
            'user',

            # Product details
            'order_item',

            # Return details
            'reason',
            'additional_comments',
            'quantity',

            # Return status
            'return_status',
            'refund_amount',

            # Timestamps
            'requested_at',
            'approved_at',
            'created_at',
            'updated_at',
        ]

        read_only_fields = fields


# 4. ADMIN RETURN DETAIL SERIALIZER
class AdminReturnDetailSerializer(serializers.ModelSerializer):

    user = AdminReturnUserSerializer(
        read_only=True
    )

    order_number = serializers.CharField(
        source='order.order_number',
        read_only=True
    )

    order_item = AdminReturnOrderItemSerializer(
        read_only=True
    )

    shipping_address = AdminReturnShippingAddressSerializer(
        source='order.shipping_address',
        read_only=True
    )

    class Meta:
        model = ReturnRequest

        fields = [
            'id',

            # Order details
            'order',
            'order_number',

            # Customer details
            'user',

            # Product details
            'order_item',

            'shipping_address',

            # Return information
            'reason',
            'additional_comments',
            'quantity',
            'return_status',

            'refund_amount',

            # Timestamps
            'requested_at',
            'approved_at',
            'created_at',
            'updated_at',
        ]

        read_only_fields = fields


# 5. ADMIN RETURN STATUS UPDATE SERIALIZER
class AdminReturnStatusUpdateSerializer(serializers.Serializer):

    return_status = serializers.ChoiceField(
        choices=ReturnRequest.RETURN_STATUS_CHOICES,
        required=True
    )

    def validate_return_status(self, value):

        instance = self.instance

        if not instance:
            raise serializers.ValidationError(
                'Return request is required.'
            )

        # ---------------------------------
        # ONLY REQUESTED CAN BE REVIEWED
        # ---------------------------------

        if instance.return_status != 'Requested':

            raise serializers.ValidationError(
                (
                    f'This return request is already '
                    f'{instance.return_status}. '
                    f'Only Requested returns can be updated.'
                )
            )

        # ---------------------------------
        # ALLOWED DECISIONS
        # ---------------------------------

        allowed_statuses = [
            'Approved',
            'Rejected',
        ]

        if value not in allowed_statuses:

            raise serializers.ValidationError(
                'Return status must be Approved or Rejected.'
            )

        return value

    def update(self, instance, validated_data):


        new_status = validated_data['return_status']

        instance.return_status = new_status

        update_fields = [
            'return_status',
            'updated_at',
        ]

        # ---------------------------------
        # APPROVAL TIMESTAMP
        # ---------------------------------

        if new_status == 'Approved':

            instance.approved_at = timezone.now()

            update_fields.append('approved_at')

        instance.save(
            update_fields=update_fields
        )

        return instance
