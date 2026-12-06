
from django.shortcuts import get_object_or_404
from django.db.models import Avg, Count, Q

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.pagination import PageNumberPagination

from admin_side.products.models import Product
from user_side.checkout.models import OrderItem

from .models import ProductReview
from .serializers import (
    ProductReviewSerializer,
    ProductReviewListSerializer,
    ProductRatingSerializer
)

from user_side.authentication.permission import IsCustomUser
from django.db.models import Case, When, Value, IntegerField
# REVIEW PAGINATION

class ProductReviewPagination(PageNumberPagination):

    page_size = 5
    page_size_query_param = 'page_size'
    max_page_size = 20


# PRODUCT REVIEW LIST AND CREATE

class ProductReviewListCreateView(APIView):

    permission_classes = [AllowAny]

    def get_permissions(self):

        if self.request.method == 'POST':
            return [IsCustomUser()]

        return [AllowAny()]

    def get(self, request, product_id):

        product = get_object_or_404(
            Product,
            id=product_id
        )
        # GET REVIEWS

        if request.user.is_authenticated:

            reviews = ProductReview.objects.filter(
                Q(product=product) & (
                    Q(is_blocked=False) |
                    Q(user=request.user)
                )
            )

        else:

            reviews = ProductReview.objects.filter(
                product=product,
                is_blocked=False
            )

        reviews = reviews.select_related(
            'user',
            'product'
        )

        # REVIEW SORTING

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
            return Response(
                {
                    'error': 'Invalid sorting option.',
                    'available_options': list(sorting_options.keys())
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if request.user.is_authenticated:

            reviews = reviews.annotate(
                own_review_priority=Case(
                    When(user=request.user, then=Value(0)),
                    default=Value(1),
                    output_field=IntegerField()
                )
            ).order_by(
                'own_review_priority',
                sorting_options[sort_by],
                '-created_at'
            )

        else:

            reviews = reviews.order_by(
                sorting_options[sort_by],
                '-created_at'
            )

        # PAGINATION

        paginator = ProductReviewPagination()

        page = paginator.paginate_queryset(
            reviews,
            request,
            view=self
        )

        serializer = ProductReviewListSerializer(
            page,
            many=True,
            context={'request': request}
        )

        return paginator.get_paginated_response(
            serializer.data
        )

    def post(self, request, product_id):

        product = get_object_or_404(
            Product,
            id=product_id
        )

        # Automatically assign product from URL

        data = request.data.copy()
        data['product'] = product.id

        serializer = ProductReviewSerializer(
            data=data,
            context={'request': request}
        )

        serializer.is_valid(raise_exception=True)

        serializer.save()

        return Response(
            {
                'message': 'Review submitted successfully.',
                'review': serializer.data
            },
            status=status.HTTP_201_CREATED
        )


# UPDATE OWN REVIEW

class ProductReviewUpdateView(APIView):

    permission_classes = [IsCustomUser]

    def patch(self, request, review_id):

        review = get_object_or_404(
            ProductReview.objects.select_related(
                'product',
                'user'
            ),
            id=review_id,
            user=request.user
        )

        # Check review eligibility

        eligible_order = OrderItem.objects.filter(
            order__user=request.user,
            product=review.product,
            status__in=['Delivered', 'Returned']
        ).exists()

        if not eligible_order:
            return Response(
                {
                    'error': 'You can edit reviews only for delivered or returned products.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = ProductReviewSerializer(
            review,
            data=request.data,
            partial=True,
            context={'request': request}
        )

        serializer.is_valid(raise_exception=True)

        serializer.save()

        return Response(
            {
                'message': 'Review updated successfully.',
                'review': serializer.data
            },
            status=status.HTTP_200_OK
        )


# PRODUCT RATING SUMMARY

class ProductRatingSummaryView(APIView):

    permission_classes = [AllowAny]

    def get(self, request, product_id):

        product = get_object_or_404(
            Product,
            id=product_id
        )

        rating_summary = ProductReview.objects.filter(
            product=product,
            is_blocked=False
        ).aggregate(

            average_rating=Avg('rating'),

            total_reviews=Count('id'),

            five_star=Count(
                'id',
                filter=Q(rating=5)
            ),

            four_star=Count(
                'id',
                filter=Q(rating=4)
            ),

            three_star=Count(
                'id',
                filter=Q(rating=3)
            ),

            two_star=Count(
                'id',
                filter=Q(rating=2)
            ),

            one_star=Count(
                'id',
                filter=Q(rating=1)
            )
        )

        # Handle products without reviews

        rating_summary['average_rating'] = (
            float(rating_summary['average_rating'])
            if rating_summary['average_rating'] is not None
            else 0.0
        )

        serializer = ProductRatingSerializer(
            rating_summary
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )


# USER REVIEW ELIGIBILITY

class ProductReviewEligibilityView(APIView):

    permission_classes = [IsCustomUser]

    def get(self, request, product_id):

        product = get_object_or_404(
            Product,
            id=product_id
        )

        # Check delivered or returned order item

        eligible_order = OrderItem.objects.filter(
            order__user=request.user,
            product=product,
            status__in=['Delivered', 'Returned']
        ).exists()

        # Check existing review

        existing_review = ProductReview.objects.filter(
            user=request.user,
            product=product
        ).first()

        can_review = (
            eligible_order and existing_review is None
        )

        can_edit = (
            eligible_order and existing_review is not None
        )

        return Response(
            {
                'product_id': product.id,
                'can_review': can_review,
                'can_edit': can_edit,
                'has_review': existing_review is not None,
                'existing_review': (
                    ProductReviewListSerializer(
                        existing_review,
                        context={'request': request}

                    ).data
                    if existing_review
                    else None
                )
            },
            status=status.HTTP_200_OK
        )


# DELETE OWN REVIEW

class ProductReviewDeleteView(APIView):

    permission_classes = [IsCustomUser]

    def delete(self, request, review_id):

        review = get_object_or_404(
            ProductReview,
            id=review_id,
            user=request.user
        )

        review.delete()

        return Response(
            {
                'message': 'Review deleted successfully.'
            },
            status=status.HTTP_200_OK
        )