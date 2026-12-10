from django.db.models import F, Q,Sum

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from rest_framework import status

from admin_side.coupons.models import Coupon
from django.utils import timezone
from .serializers import UserCouponSerializer,UserReferralHistorySerializer
from decimal import Decimal
from rest_framework.pagination import PageNumberPagination
from admin_side.referral.models import Referral, ReferralSettings
from user_side.authentication.permission import IsCustomUser
from django.contrib.auth import get_user_model
from django.db import transaction, IntegrityError
from rest_framework import status, serializers
from user_side.checkout.models import (
    Wallet,
    WalletTransaction
)


User = get_user_model()

class UserAvailableCouponsAPIView(APIView):

    permission_classes = [IsCustomUser]

    def get(self, request):

        coupons = Coupon.objects.filter(
            status=Coupon.Status.ACTIVE,
            expiry_date__gt=timezone.now()
        ).filter(
            Q(usage_limit__isnull=True) |
            Q(used_count__lt=F("usage_limit"))
        ).order_by("-created_at")

        serializer = UserCouponSerializer(
            coupons,
            many=True,
            context={"request": request}
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )





    




# =====================================================
# REFERRAL HISTORY PAGINATION
# =====================================================

class UserReferralPagination(PageNumberPagination):

    page_size = 5


# =====================================================
# USER REFERRAL DASHBOARD API
# =====================================================

class UserReferralAPIView(APIView):

    permission_classes = [IsCustomUser]

    pagination_class = UserReferralPagination


    def get(self, request):

        user = request.user


        # ---------------------------------------------
        # GET REFERRAL SETTINGS
        # ---------------------------------------------

        referral_settings, created = ReferralSettings.objects.get_or_create(
            pk=1
        )


        # ---------------------------------------------
        # GET USER REFERRALS
        # ---------------------------------------------

        referrals = Referral.objects.filter(
            referrer=user
        ).select_related(
            'referred_user'
        ).order_by(
            '-created_at'
        )


        # ---------------------------------------------
        # TOTAL REFERRALS
        # ---------------------------------------------

        total_referrals = referrals.count()


        # ---------------------------------------------
        # REMAINING REFERRALS
        # ---------------------------------------------

        remaining_referrals = max(
            referral_settings.max_referrals_per_user - total_referrals,
            0
        )


        # ---------------------------------------------
        # TOTAL REWARDS EARNED
        # Only successfully credited rewards
        # ---------------------------------------------

        reward_total = referrals.filter(
            referrer_rewarded=True
        ).aggregate(
            total=Sum('referrer_reward_amount')
        )

        total_rewards_earned = (
            reward_total['total'] or Decimal('0.00')
        )


        # ---------------------------------------------
        # EMAIL SEARCH
        # ---------------------------------------------

        search = request.query_params.get(
            'search',
            ''
        ).strip()

        history_queryset = referrals

        if search:

            history_queryset = history_queryset.filter(
                referred_user__email__icontains=search
            )


        # ---------------------------------------------
        # PAGINATION
        # ---------------------------------------------

        paginator = self.pagination_class()

        page = paginator.paginate_queryset(
            history_queryset,
            request,
            view=self
        )

        serializer = UserReferralHistorySerializer(
            page,
            many=True
        )


        # ---------------------------------------------
        # PAGINATED RESPONSE
        # ---------------------------------------------

        paginated_response = paginator.get_paginated_response(
            serializer.data
        )

        response_data = dict(
            paginated_response.data
        )


        # ---------------------------------------------
        # REFERRAL DASHBOARD DATA
        # ---------------------------------------------

        response_data.update({

            'is_enabled': referral_settings.is_enabled,

            'referral_code': user.referral_code,

            'referrer_reward': referral_settings.referrer_reward,

            'total_referrals': total_referrals,

            'remaining_referrals': remaining_referrals,

            'total_rewards_earned': total_rewards_earned,

            'max_referrals_per_user':
                referral_settings.max_referrals_per_user,

        })


        return Response(response_data)



