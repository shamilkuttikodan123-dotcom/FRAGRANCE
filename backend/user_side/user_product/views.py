from django.db.models import Q, F, Prefetch
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from rest_framework.pagination import PageNumberPagination
from django.shortcuts import get_object_or_404
from admin_side.products.models import Product, ProductSize
from .serializers import UserProductSerializer,UserProductDetailSerializer
from django.db.models import Q, F, Prefetch, Sum
from django.db.models import (
    F, Q, Value, Case, When, DecimalField,
    ExpressionWrapper, OuterRef, Subquery,
    Avg, Count, IntegerField, FloatField,
    Prefetch
)
from django.db.models.functions import Coalesce
from user_side.reviews.models import ProductReview


def add_review_summary(queryset):

    review_summary = ProductReview.objects.filter(
        product_id=OuterRef('pk'),
        is_blocked=False

    ).order_by().values(
        'product_id'
    ).annotate(
        average_rating=Avg('rating'),
        total_reviews=Count('id')
    )

    return queryset.annotate(
        average_rating=Subquery(
            review_summary.values('average_rating')[:1],
            output_field=FloatField()
        ),
        total_reviews=Coalesce(
            Subquery(
                review_summary.values('total_reviews')[:1],
                output_field=IntegerField()
            ),
            Value(0)
        )
    )


class CategoryProductPagination(PageNumberPagination):
    page_size = 8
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

        # 3. Multiple category filter
        categories = request.query_params.get('categories', '')

        if categories:
            category_ids = [
                category_id.strip()
                for category_id in categories.split(',')
                if category_id.strip().isdigit()
            ]

            if category_ids:
                products = products.filter(
                    category_id__in=category_ids
                )

        # 2. Primary variant price
        products = products.annotate(
            primary_price=F('sizes__price')
        )
        # Primary variant original price
        products = products.annotate(
            primary_price=F('sizes__price')
        )

        # Effective discount: highest of product offer and active category offer
        products = products.annotate(
            effective_discount=Case(
                When(
                    category__status='Active',
                    category__is_category_offer_active=True,
                    then=Case(
                        When(
                            is_product_offer_active=True,
                            then=Case(
                                When(
                                    product_offer_percentage__gte=F(
                                        'category__category_offer_percentage'
                                    ),
                                    then=F('product_offer_percentage')
                                ),
                                default=F('category__category_offer_percentage'),
                                output_field=DecimalField(
                                    max_digits=5,
                                    decimal_places=2
                                )
                            )
                        ),
                        default=F('category__category_offer_percentage'),
                        output_field=DecimalField(
                            max_digits=5,
                            decimal_places=2
                        )
                    )
                ),
                When(
                    is_product_offer_active=True,
                    then=F('product_offer_percentage')
                ),
                default=Value(0),
                output_field=DecimalField(
                    max_digits=5,
                    decimal_places=2
                )
            )
        )

        # Final discounted price
        products = products.annotate(
            final_price=ExpressionWrapper(
                F('primary_price') * (
                    Value(100) - F('effective_discount')
                ) / Value(100),
                output_field=DecimalField(
                    max_digits=12,
                    decimal_places=2
                )
            )
        )

        # Price range filter based on final discounted price
        min_price = request.query_params.get('min_price')
        max_price = request.query_params.get('max_price')

        if min_price:
            products = products.filter(
                final_price__gte=min_price
            )

        if max_price:
            products = products.filter(
                final_price__lte=max_price
            )

        # 3. Search - product name and description
        search = request.query_params.get('search', '').strip()

        if search:
            products = products.filter(
                Q(product_name__icontains=search) |
                Q(description__icontains=search)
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
            sort_fields.append('final_price')

        elif price_sort == 'high':
            sort_fields.append('-final_price')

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

        # Add average rating and total reviews
        products = add_review_summary(products)

        # 7. Pagination
        paginator = CategoryProductPagination()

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
            add_review_summary(
                Product.objects.filter(
                    is_active=True,
                    category__status='Active'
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
        )

        related_products = add_review_summary(
            related_products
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





class ProductPagination(PageNumberPagination):
    page_size = 4
    page_query_param = 'page'
    page_size_query_param = 'page_size'
    max_page_size = 4
   




class NewArrivalsView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        # 1. Get all Best Seller product IDs

        best_seller_ids = Product.objects.filter(
            is_active=True,
            category__status='Active',
            order_items__status__in=[
                'Pending',
                'Processing',
                'Shipped',
                'Delivered'
            ]
        ).annotate(
            total_sold=Sum('order_items__quantity')
        ).filter(
            total_sold__gt=0
        ).values_list(
            'id',
            flat=True
        ).distinct()


        # 2. Get active and available products

        products = Product.objects.filter(
            is_active=True,
            category__status='Active',
            status='In Stock',
            product_total_quantity__gt=0,
            sizes__is_active=True,
            sizes__is_primary=True,
            sizes__stock_quantity__gt=0
        ).exclude(
            id__in=best_seller_ids
        )


        # 3. Fetch related data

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


        # 4. Latest products first

        products = products.order_by(
            '-created_at'
        ).distinct()

        products = add_review_summary(products)


        # 5. Apply pagination

        paginator = ProductPagination()

        paginated_products = paginator.paginate_queryset(
            products,
            request,
            view=self
        )


        # 6. Serialize products

        serializer = UserProductSerializer(
            paginated_products,
            many=True
        )


        # 7. Return paginated response

        return paginator.get_paginated_response(
            serializer.data
        )



class BestSellersView(APIView):

    permission_classes = [AllowAny]

    def get(self, request):

        # 1. Get active products with eligible order items

        products = Product.objects.filter(
            is_active=True,
            category__status='Active',
            order_items__status__in=[
                'Pending',
                'Processing',
                'Shipped',
                'Delivered'
            ]
        )


        # 2. Calculate total quantity sold

        products = products.annotate(
            total_sold=Sum('order_items__quantity')
        ).filter(
            total_sold__gt=0
        )


        # 3. Fetch related data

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


        # 4. Highest selling products first

        products = products.order_by(
            '-total_sold',
            '-created_at'
        ).distinct()

        products = add_review_summary(products)


        # 5. Apply pagination

        paginator = ProductPagination()

        paginated_products = paginator.paginate_queryset(
            products,
            request,
            view=self
        )


        # 6. Serialize products

        serializer = UserProductSerializer(
            paginated_products,
            many=True
        )


        # 7. Return paginated response

        return paginator.get_paginated_response(
            serializer.data
        )

    
