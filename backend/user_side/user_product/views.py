from django.db.models import Q, F, Prefetch
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from rest_framework.pagination import PageNumberPagination
from django.shortcuts import get_object_or_404
from admin_side.products.models import Product, ProductSize
from .serializers import UserProductSerializer,UserProductDetailSerializer


class ProductPagination(PageNumberPagination):
    page_size = 6
    page_size_query_param = None


class UserProductListView(APIView):

    permission_classes = [AllowAny]

    def get(self, request, category_id=None):

        # 1. Base queryset
        products = Product.objects.filter(
            is_active=True,
            category__status='Active',
            sizes__is_active=True,
            sizes__is_primary=True
        )

        # 2. Filter products by category
        if category_id:
            products = products.filter(
                category_id=category_id
            )

        # 2. Primary variant price
        products = products.annotate(
            primary_price=F('sizes__price')
        )

        # 3. Search - product name and description
        search = request.query_params.get('search', '').strip()

        if search:
            products = products.filter(
                Q(product_name__istartswith=search) |
                Q(description__istartswith=search)
            )


        # 5. Sorting
        name_sort = request.query_params.get('name_sort', '')
        price_sort = request.query_params.get('price_sort', '')

        sort_fields = []

        # Name sorting
        if name_sort == 'az':
            sort_fields.append('product_name')

        elif name_sort == 'za':
            sort_fields.append('-product_name')

        # Primary variant price sorting
        if price_sort == 'low':
            sort_fields.append('primary_price')

        elif price_sort == 'high':
            sort_fields.append('-primary_price')

        # Apply sorting
        if sort_fields:
            products = products.order_by(*sort_fields, 'id')
        else:
            products = products.order_by('-created_at')

        # 6. Fetch related images and active variants
        products = products.select_related(
            'category'
        ).prefetch_related(
            'images',
            Prefetch(
                'sizes',
                queryset=ProductSize.objects.filter(
                    is_active=True
                )
            )
        ).distinct()

        # 7. Pagination
        paginator = ProductPagination()

        paginated_products = paginator.paginate_queryset(
            products,
            request
        )

        # 8. Serialization
        serializer = UserProductSerializer(
            paginated_products,
            many=True
        )

        response = paginator.get_paginated_response(serializer.data)

        return response





class UserProductDetailView(APIView):

    permission_classes = [AllowAny]

    def get(self, request, product_id):

        # 1. Get selected active product
        product = get_object_or_404(
            Product.objects.filter(
                is_active=True,
                category__status='Active'
            ).prefetch_related(
                'images',
                Prefetch(
                    'sizes',
                    queryset=ProductSize.objects.filter(
                        is_active=True
                    )
                )
            ),
            id=product_id
        )

        # 2. Serialize product details
        serializer = UserProductDetailSerializer(product)

        # 3. Get related products
        related_products = Product.objects.filter(
            is_active=True,
            category__status='Active',
            category_id=product.category_id,
            status='In Stock',
            product_total_quantity__gt=0,
            sizes__is_active=True,
            sizes__is_primary=True,
            sizes__stock_quantity__gt=0
        ).exclude(
            id=product.id
        ).select_related(
            'category'
        ).prefetch_related(
            'images',
            Prefetch(
                'sizes',
                queryset=ProductSize.objects.filter(
                    is_active=True
                )
            )
        ).distinct().order_by(
            '-created_at'
        )[:4]

        # 4. Serialize related products
        related_serializer = UserProductSerializer(
            related_products,
            many=True
        )

        # 5. Return response
        return Response({
            'message': 'Product details fetched successfully',
            'product': serializer.data,
            'related_products': related_serializer.data
        })


class NewArrivalsView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        # 1. Get only active and available products
        products = Product.objects.filter(
            is_active=True,
            category__status='Active',
            status='In Stock',
            product_total_quantity__gt=0,
            sizes__is_active=True,
            sizes__is_primary=True,
            sizes__stock_quantity__gt=0
        )

        # 2. Fetch related category, images and sizes
        products = products.select_related(
            'category'
        ).prefetch_related(
            'images',
            Prefetch(
                'sizes',
                queryset=ProductSize.objects.filter(
                    is_active=True
                )
            )
        )

        # 3. Latest products first
        products = products.order_by(
            '-created_at'
        ).distinct()[:4]

        # 4. Serialize products
        serializer = UserProductSerializer(
            products,
            many=True
        )

        # 5. Return response
        return Response({
            'success': True,
            'message': 'New arrivals fetched successfully',
            'products': serializer.data
        })
