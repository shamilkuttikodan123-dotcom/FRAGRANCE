from rest_framework import serializers

from .models import Referral, ReferralSettings


class ReferralListSerializer(serializers.ModelSerializer):

    referral_code = serializers.CharField(
        source='referrer.referral_code',
        read_only=True
    )

    referrer_user_id = serializers.IntegerField(
        source='referrer.id',
        read_only=True
    )

    referrer_email = serializers.EmailField(
        source='referrer.email',
        read_only=True
    )

    referred_user_id = serializers.IntegerField(
        source='referred_user.id',
        read_only=True
    )

    referred_user_email = serializers.EmailField(
        source='referred_user.email',
        read_only=True
    )

    class Meta:
        model = Referral
        fields = [
            'id',
            'referral_code',
            'referrer_user_id',
            'referrer_email',
            'referred_user_id',
            'referred_user_email',
            'referrer_reward_amount',
            'created_at',
        ]


class ReferralDetailSerializer(serializers.ModelSerializer):

    referral_code = serializers.CharField(
        source='referrer.referral_code',
        read_only=True
    )

    referrer_user_id = serializers.IntegerField(
        source='referrer.id',
        read_only=True
    )

    referrer_full_name = serializers.CharField(
        source='referrer.full_name',
        read_only=True
    )

    referrer_email = serializers.EmailField(
        source='referrer.email',
        read_only=True
    )

    referred_user_id = serializers.IntegerField(
        source='referred_user.id',
        read_only=True
    )

    referred_user_full_name = serializers.CharField(
        source='referred_user.full_name',
        read_only=True
    )

    referred_user_email = serializers.EmailField(
        source='referred_user.email',
        read_only=True
    )

    class Meta:
        model = Referral
        fields = [
            'id',
            'referral_code',

            'referrer_user_id',
            'referrer_full_name',
            'referrer_email',

            'referred_user_id',
            'referred_user_full_name',
            'referred_user_email',

            'referrer_reward_amount',

            'referrer_rewarded',

            'created_at',
        ]



class ReferralSettingsSerializer(serializers.ModelSerializer):

    class Meta:
        model = ReferralSettings
        fields = [
            'id',
            'is_enabled',
            'referrer_reward',
            'max_referrals_per_user',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'created_at',
            'updated_at',
        ]

    def validate_max_referrals_per_user(self, value):
        if value < 1:
            raise serializers.ValidationError(
                "Maximum referrals per user must be at least 1."
            )

        return value

    def validate_referrer_reward(self, value):
        if value < 0:
            raise serializers.ValidationError(
                "Referrer reward cannot be negative."
            )

        return value

   

