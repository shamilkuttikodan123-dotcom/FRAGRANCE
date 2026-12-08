
from django.shortcuts import get_object_or_404
from django.db.models import Count, Sum, Q

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.pagination import PageNumberPagination

from admin_side.admin_auth.permission import IsCustomAdmin

from .models import Referral, ReferralSettings
from .serializers import (
    ReferralListSerializer,
    ReferralDetailSerializer,
    ReferralSettingsSerializer,
)


# REFERRAL PAGINATION

class ReferralPagination(PageNumberPagination):

    page_size = 5


# REFERRAL LIST API

class ReferralListAPIView(APIView):

    permission_classes = [IsCustomAdmin]

    def get(self, request):

        referrals = Referral.objects.select_related(
            'referrer',
            'referred_user'
        ).order_by('-created_at')

        # SEARCH

        search_query = request.query_params.get(
            'search',
            ''
        ).strip()

        if search_query:

            referrals = referrals.filter(

                Q(referrer__full_name__icontains=search_query) |

                Q(referrer__email__icontains=search_query) |

                Q(referred_user__full_name__icontains=search_query) |

                Q(referred_user__email__icontains=search_query)

            )

        # REFERRAL STATISTICS

        stats = Referral.objects.aggregate(

            total_referrals=Count('id'),

            total_referrers=Count(
                'referrer',
                distinct=True
            ),

            referrer_rewards=Sum(
                'referrer_reward_amount'
            )
        )

        total_rewards_paid = (
            stats['referrer_rewards'] or 0
        )

        referral_stats = {
            'total_referrals': stats['total_referrals'],
            'total_rewards_paid': total_rewards_paid,
            'total_referrers': stats['total_referrers'],
        }

        # PAGINATION

        paginator = ReferralPagination()

        page = paginator.paginate_queryset(
            referrals,
            request,
            view=self
        )

        serializer = ReferralListSerializer(
            page,
            many=True
        )

        response = paginator.get_paginated_response(
            serializer.data
        )

        # ADD STATISTICS TO RESPONSE

        response.data['stats'] = referral_stats

        return response


# REFERRAL DETAIL API

class ReferralDetailAPIView(APIView):

    permission_classes = [IsCustomAdmin]

    def get(self, request, pk):

        referral = get_object_or_404(
            Referral.objects.select_related(
                'referrer',
                'referred_user',
                'referrer_wallet_transaction'
            ),
            pk=pk
        )

        serializer = ReferralDetailSerializer(referral)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


# REFERRAL SETTINGS API

class ReferralSettingsAPIView(APIView):

    permission_classes = [IsCustomAdmin]

    def get_settings(self):

        settings_obj, created = ReferralSettings.objects.get_or_create(
            pk=1
        )

        return settings_obj

    def get(self, request):

        settings_obj = self.get_settings()

        serializer = ReferralSettingsSerializer(settings_obj)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )

    def put(self, request):

        settings_obj = self.get_settings()

        serializer = ReferralSettingsSerializer(
            settings_obj,
            data=request.data
        )

        if serializer.is_valid():

            serializer.save()

            return Response(
                {
                    'message': 'Referral settings updated successfully.',
                    'data': serializer.data
                },
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    def patch(self, request):

        settings_obj = self.get_settings()

        serializer = ReferralSettingsSerializer(
            settings_obj,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():

            serializer.save()

            return Response(
                {
                    'message': 'Referral settings updated successfully.',
                    'data': serializer.data
                },
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )
