from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.permissions import BasePermission
from .models import Category
from .serializers import CategorySerializer
from django.db.models import Q, Count
class IsCustomAdmin(BasePermission):

    def has_permission(self, request, view):

        user = request.user

        return (
            user
            and user.is_authenticated
            and user.role == 'admin'
            and user.is_staff
            and user.is_superuser
            and user.is_active
            and not user.is_blocked
            and user.is_email_verified
        )

class CategoryPagination(PageNumberPagination):

    page_size = 5
    page_size_query_param = 'page_size'
    max_page_size = 10


class CategoryView(APIView):

    permission_classes = [IsCustomAdmin]
    parser_classes = [MultiPartParser, FormParser]
    # Display and Search Categories
    def get(self, request, pk=None):

        # Get Specific Category
        if pk:

            try:
                category = Category.objects.get(pk=pk)

            except Category.DoesNotExist:
                return Response(
                    {'error': 'Category not found'},
                    status=status.HTTP_404_NOT_FOUND
                )

            products = category.products.all()

            stats = {
                'active_products': products.filter(is_active=True).count(),
                'inactive_products': products.filter(is_active=False).count(),
                'total_products': products.count()
            }

            serializer = CategorySerializer(category)

            return Response(
                {
                    'data': serializer.data,
                    'stats': stats
                },
                status=status.HTTP_200_OK
            )

        # Display and Search All Categories
        search = request.query_params.get('search', '').strip()

        # Category status filter
        category_status = request.query_params.get('status', '').strip()

        categories = Category.objects.annotate(
            total_products=Count('products', distinct=True)
        )

        # Overall Statistics
        active_count = categories.filter(status='Active').count()
        inactive_count = categories.filter(status='Inactive').count()

        stats = {
            'active': active_count,
            'inactive': inactive_count,
            'total': categories.count()
        }

        # Search Filter
        if search:
            categories = categories.filter(
                Q(category_name__istartswith=search) |
                Q(description__istartswith=search)
            )

        # Active / Inactive Filter
        if category_status:
            if category_status.lower() in ['active', 'inactive']:
                categories = categories.filter(
                    status__iexact=category_status
                )

        # Latest First
        categories = categories.order_by('-created_at')

        # Pagination
        paginator = CategoryPagination()

        paginated_categories = paginator.paginate_queryset(
            categories, request
        )

        serializer = CategorySerializer(
            paginated_categories, many=True
        )

        response = paginator.get_paginated_response(serializer.data)

        response.data['stats'] = stats

        return response

    # Add Category
    def post(self, request):

        serializer = CategorySerializer(data=request.data)

        if serializer.is_valid():
            serializer.save()

            return Response(
                {
                    'message': 'Category created successfully',
                    'data': serializer.data
                },
                status=status.HTTP_201_CREATED
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    # Edit Category
    def put(self, request, pk):

        try:
            category = Category.objects.get(pk=pk)

        except Category.DoesNotExist:
            return Response(
                {'error': 'Category not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = CategorySerializer(
            category,
            data=request.data
        )

        if serializer.is_valid():

            serializer.save()

            return Response(
                {
                    'message': 'Category updated successfully',
                    'data': serializer.data
                },
                status=status.HTTP_200_OK
            )

        return Response(
            serializer.errors,
            status=status.HTTP_400_BAD_REQUEST
        )

    # Toggle Category Status (Active / Inactive)
    def patch(self, request, pk):

        try:
            category = Category.objects.get(pk=pk)

        except Category.DoesNotExist:
            return Response(
                {'error': 'Category not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Toggle Status
        if category.status == 'Active':
            category.status = 'Inactive'
        else:
            category.status = 'Active'

        category.save(update_fields=['status'])

        return Response(
            {
                'message': f'Category {category.status.lower()} successfully',
                'status': category.status
            },
            status=status.HTTP_200_OK
        )