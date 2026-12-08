from rest_framework import serializers

from admin_side.coupons.models import Coupon, CouponUsage
from django.utils import timezone

from rest_framework import serializers

from admin_side.referral.models import Referral

class UserCouponSerializer(serializers.ModelSerializer):

    remaining_uses = serializers.SerializerMethodField()
    is_used = serializers.SerializerMethodField()
    is_expired = serializers.SerializerMethodField()

    class Meta:
        model = Coupon

        fields = [
            "id",
            "coupon_code",
            "description",
            "discount_type",
            "discount_value",
            "expiry_date",
            "usage_limit",
            "remaining_uses",
            "is_used",
            "is_expired",
        ]

        read_only_fields = fields

    def get_remaining_uses(self, obj):

        if obj.usage_limit is None:
            return None

        return max(
            obj.usage_limit - obj.used_count,
            0
        )

    def get_is_used(self, obj):

        user = self.context["request"].user

        if not user.is_authenticated:
            return False

        return CouponUsage.objects.filter(
            coupon=obj,
            user=user
        ).exists()

    def get_is_expired(self, obj):

        return obj.expiry_date <= timezone.now()




#Referral side ------------------------




class UserReferralHistorySerializer(serializers.ModelSerializer):

    referred_user_email = serializers.EmailField(
        source='referred_user.email',
        read_only=True
    )

    joined_at = serializers.DateTimeField(
        source='created_at',
        read_only=True
    )

    reward_amount = serializers.DecimalField(
        source='referrer_reward_amount',
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    reward_status = serializers.SerializerMethodField()


    class Meta:
        model = Referral

        fields = [
            'id',
            'referred_user_email',
            'joined_at',
            'reward_amount',
            'reward_status',
        ]

        read_only_fields = fields


    def get_reward_status(self, obj):

        if obj.referrer_rewarded:
            return "Credited"

        return "Pending"




