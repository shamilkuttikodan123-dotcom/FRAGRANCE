from rest_framework import serializers

from user_side.reviews.models import ProductReview

class AdminProductReviewSerializer(serializers.ModelSerializer):

    customer_name = serializers.CharField(
        source='user.full_name',
        read_only=True
    )

    customer_email = serializers.EmailField(
        source='user.email',
        read_only=True
    )

    product_name = serializers.CharField(
        source='product.product_name',
        read_only=True
    )

    product_id = serializers.IntegerField(
        source='product.id',
        read_only=True
    )

    status = serializers.SerializerMethodField()

    class Meta:
        model = ProductReview

        fields = [
            'id',
            'customer_name',
            'customer_email',
            'product_id',
            'product_name',
            'rating',
            'review',
            'status',
            'created_at',
            'updated_at',
        ]

        read_only_fields = fields

    def get_status(self, obj):

        return 'Rejected' if obj.is_blocked else 'Approved'




# ADMIN REVIEW STATUS SERIALIZER

class AdminReviewStatusSerializer(serializers.ModelSerializer):

    status = serializers.ChoiceField(
        choices=[
            ('approved', 'Approved'),
            ('rejected', 'Rejected'),
        ],
        write_only=True
    )

    class Meta:
        model = ProductReview
        fields = ['status']

    def update(self, instance, validated_data):

        status_value = validated_data.get('status')

        if status_value == 'approved':
            instance.is_blocked = False

        elif status_value == 'rejected':
            instance.is_blocked = True

        instance.save(update_fields=['is_blocked'])

        return instance