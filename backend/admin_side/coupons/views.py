
from django.utils import timezone
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from django.db.models import Count, Q
from .models import Coupon, CouponUsage
from .serializers import CouponSerializer, CouponUsageSerializer

from admin_side.admin_auth.permission import IsCustomAdmin

# COUPON PAGINATION

class CouponPagination(PageNumberPagination):

    page_size = 5
    page_size_query_param = "page_size"
    max_page_size = 50


# 1. COUPON LIST AND CREATE

class AdminCouponListCreateAPIView(APIView):

    permission_classes = [IsAuthenticated, IsCustomAdmin]


    def get(self, request):

        coupons = Coupon.objects.all().order_by("-created_at")

        # COUPON STATISTICS

        coupon_stats = Coupon.objects.aggregate(

            total_coupons=Count("id"),

            active_coupons=Count(
                "id",
                filter=Q(status=Coupon.Status.ACTIVE)
            ),

            inactive_coupons=Count(
                "id",
                filter=Q(status=Coupon.Status.INACTIVE)
            )
        )

        # FILTER BY STATUS

        coupon_status = request.query_params.get("status")

        if coupon_status:
            coupons = coupons.filter(status=coupon_status)

        # SEARCH BY COUPON CODE

        search = request.query_params.get("search")

        if search:
            coupons = coupons.filter(
                coupon_code__icontains=search.strip()
            )

        # PAGINATION

        paginator = CouponPagination()

        page = paginator.paginate_queryset(coupons, request)

        serializer = CouponSerializer(page, many=True)

        return paginator.get_paginated_response({

            "success": True,

            "message": "Coupons retrieved successfully.",

            "stats": coupon_stats,

            "data": serializer.data

        })

    def post(self, request):

        serializer = CouponSerializer(data=request.data)

        if serializer.is_valid():

            serializer.save()

            return Response({
                "success": True,
                "message": "Coupon created successfully.",
                "data": serializer.data
            }, status=status.HTTP_201_CREATED)

        return Response({
            "success": False,
            "message": "Coupon creation failed.",
            "errors": serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


# 2. COUPON DETAIL AND USAGE HISTORY

class AdminCouponDetailAPIView(APIView):

    permission_classes = [IsAuthenticated, IsCustomAdmin]

    def get(self, request, coupon_id):

        coupon = get_object_or_404(
            Coupon,
            id=coupon_id
        )

        coupon_serializer = CouponSerializer(coupon)

        usages = CouponUsage.objects.filter(
            coupon=coupon
        ).select_related(
            "user",
            "order"
        ).order_by("-used_at")

        paginator = CouponPagination()

        page = paginator.paginate_queryset(usages, request)

        usage_serializer = CouponUsageSerializer(
            page,
            many=True
        )

        return Response({
            "success": True,
            "message": "Coupon details retrieved successfully.",
            "data": {
                "coupon": coupon_serializer.data,
                "usages": usage_serializer.data,
                "usage_count": coupon.used_count
            },
            "pagination": {
                "count": paginator.page.paginator.count,
                "next": paginator.get_next_link(),
                "previous": paginator.get_previous_link()
            }
        }, status=status.HTTP_200_OK)

    def put(self, request, coupon_id):

        coupon = get_object_or_404(
            Coupon,
            id=coupon_id
        )

        serializer = CouponSerializer(
            coupon,
            data=request.data
        )

        if serializer.is_valid():

            serializer.save()

            return Response({
                "success": True,
                "message": "Coupon updated successfully.",
                "data": serializer.data
            }, status=status.HTTP_200_OK)

        return Response({
            "success": False,
            "message": "Coupon update failed.",
            "errors": serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request, coupon_id):

        coupon = get_object_or_404(
            Coupon,
            id=coupon_id
        )

        serializer = CouponSerializer(
            coupon,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():

            serializer.save()

            return Response({
                "success": True,
                "message": "Coupon updated successfully.",
                "data": serializer.data
            }, status=status.HTTP_200_OK)

        return Response({
            "success": False,
            "message": "Coupon update failed.",
            "errors": serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)


# 3. COUPON ACTIVE / INACTIVE

class AdminCouponStatusAPIView(APIView):

    permission_classes = [IsAuthenticated, IsCustomAdmin]

    def patch(self, request, coupon_id):

        coupon = get_object_or_404(
            Coupon,
            id=coupon_id
        )

        new_status = request.data.get("status")

        if new_status not in [
            Coupon.Status.ACTIVE,
            Coupon.Status.INACTIVE
        ]:

            return Response({
                "success": False,
                "message": "Invalid status. Choose Active or Inactive."
            }, status=status.HTTP_400_BAD_REQUEST)

        serializer = CouponSerializer(
            coupon,
            data={"status": new_status},
            partial=True
        )

        if serializer.is_valid():

            serializer.save()

            message = (
                "Coupon activated successfully."
                if new_status == Coupon.Status.ACTIVE
                else "Coupon deactivated successfully."
            )

            return Response({
                "success": True,
                "message": message,
                "data": serializer.data
            }, status=status.HTTP_200_OK)

        return Response({
            "success": False,
            "message": "Coupon status update failed.",
            "errors": serializer.errors
        }, status=status.HTTP_400_BAD_REQUEST)
