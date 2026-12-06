
from datetime import timedelta

from django.utils import timezone
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.pagination import PageNumberPagination

from user_side.reviews.models import ProductReview
from .serializers import AdminProductReviewSerializer,AdminReviewStatusSerializer
from django.db.models import Q, Count
from admin_side.admin_auth.permission import IsCustomAdmin

# REVIEW PAGINATION

class ReviewPagination(PageNumberPagination):

    page_size = 5
    page_size_query_param = 'page_size'
    max_page_size = 20


# ADMIN REVIEW LIST

class AdminProductReviewListView(APIView):

    permission_classes = [IsCustomAdmin]

    def get(self, request):

        reviews = ProductReview.objects.select_related(
            'user',
            'product'
        )


        # REVIEW STATISTICS

        review_stats = ProductReview.objects.aggregate(

            total_reviews=Count('id'),

            approved_reviews=Count(
                'id',
                filter=Q(is_blocked=False)
            ),

            rejected_reviews=Count(
                'id',
                filter=Q(is_blocked=True)
            )

        )

        # SEARCH BY PRODUCT NAME / PRODUCT ID

        search = request.query_params.get(
            'search',
            ''
        ).strip()

        if search:

            search_filter = Q(
                product__product_name__icontains=search
            )

            if search.isdigit():

                search_filter |= Q(
                    product_id=int(search)
                )

            reviews = reviews.filter(search_filter)

        # REVIEW STATUS FILTER

        review_status = request.query_params.get(
            'status',
            'all'
        ).lower()

        if review_status == 'approved':

            reviews = reviews.filter(
                is_blocked=False
            )

        elif review_status == 'rejected':

            reviews = reviews.filter(
                is_blocked=True
            )

        elif review_status != 'all':

            raise ValidationError({
                'status': 'Invalid status. Use all, approved or rejected.'
            })

        # RATING FILTER

        rating = request.query_params.get(
            'rating',
            'all'
        )

        if rating != 'all':

            if not rating.isdigit() or int(rating) not in range(1, 6):

                raise ValidationError({
                    'rating': 'Rating must be between 1 and 5.'
                })

            reviews = reviews.filter(
                rating=int(rating)
            )

        # DATE FILTER

        date_filter = request.query_params.get(
            'date',
            'all'
        ).lower()

        today = timezone.localdate()

        if date_filter == 'today':

            reviews = reviews.filter(
                created_at__date=today
            )

        elif date_filter == '7':

            start_date = today - timedelta(days=6)

            reviews = reviews.filter(
                created_at__date__gte=start_date,
                created_at__date__lte=today
            )

        elif date_filter == '30':

            start_date = today - timedelta(days=29)

            reviews = reviews.filter(
                created_at__date__gte=start_date,
                created_at__date__lte=today
            )


        elif date_filter != 'all':

            raise ValidationError({
                'date': 'Invalid date filter.'
            })

        # SORTING

        sort_by = request.query_params.get(
            'sort_by',
            'newest'
        )

        sorting_options = {
            'newest': '-created_at',
            'oldest': 'created_at',
            'highest_rating': '-rating',
            'lowest_rating': 'rating',
        }

        if sort_by not in sorting_options:

            raise ValidationError({
                'sort_by': 'Invalid sorting option.',
                'available_options': list(sorting_options.keys())
            })

        reviews = reviews.order_by(
            sorting_options[sort_by],
            '-created_at'
        )

        # PAGINATION

        paginator = ReviewPagination()

        page = paginator.paginate_queryset(
            reviews,
            request,
            view=self
        )

        serializer = AdminProductReviewSerializer(
            page,
            many=True
        )

        response = paginator.get_paginated_response(
            serializer.data
        )

        response.data['stats'] = review_stats

        return response
            


# ADMIN REVIEW STATUS UPDATE

class AdminReviewStatusUpdateView(APIView):

    permission_classes = [IsCustomAdmin]

    def patch(self, request, review_id):

        review = get_object_or_404(
            ProductReview,
            id=review_id
        )

        serializer = AdminReviewStatusSerializer(
            review,
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        serializer.save()

        return Response(
            {
                'message': 'Review status updated successfully.',
                'review_id': review.id,
                'status': (
                    'Rejected' if review.is_blocked else 'Approved'
                )
            },
            status=status.HTTP_200_OK
        )