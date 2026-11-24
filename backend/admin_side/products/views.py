
from django.db.models import Min, Q

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import BasePermission
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from .models import Product
import json
from .serializers import (
    AdminProductCreateSerializer,
    AdminProductEditSerializer,
    AdminProductDetailSerializer,
    AdminProductListSerializer
)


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


class ProductPagination(PageNumberPagination):

    page_size = 5
    page_size_query_param = 'page_size'
    max_page_size = 50






class AdminProductView(APIView):
    parser_classes = [
        MultiPartParser,
        FormParser,
        JSONParser
    ]

    permission_classes = [IsCustomAdmin]

    def get_product(self, product_id):

        return Product.objects.select_related(
            'category'
        ).prefetch_related(
            'images',
            'sizes'
        ).filter(
            id=product_id
        ).first()

    # GET - Product List / Product Details
    def get(self, request, product_id=None):

        # Product Details
        if product_id is not None:

            product = self.get_product(product_id)

            if not product:
                return Response(
                    {'error': 'Product not found'},
                    status=status.HTTP_404_NOT_FOUND
                )

            serializer = AdminProductDetailSerializer(product)

            return Response(
                {
                    'message': 'Product details fetched successfully',
                    'data': serializer.data
                },
                status=status.HTTP_200_OK
            )

        # Product List
        products = Product.objects.all().select_related(
                'category'
            ).prefetch_related(
                'images'
            ).order_by('-created_at')

        # Search
        search = request.query_params.get('search', '').strip()

        if search:
            products = products.filter(
                Q(product_name__istartswith=search) |
                Q(category__category_name__istartswith=search)
            ).distinct()

        # Status Filter
        product_status = request.query_params.get(
            'status', ''
        ).strip()

        if product_status:

            valid_statuses = [
                'Active',
                'Inactive',
                'In Stock',
                'Out of Stock'

            ]

            if product_status not in valid_statuses:
                return Response(
                    {'error': 'Invalid status filter'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            if product_status == 'Active':
                products = products.filter(is_active=True)

            elif product_status == 'Inactive':
                products = products.filter(is_active=False)

            else:

                products = products.filter(status=product_status)

        
        # Product Statistics
        total_products = Product.objects.count()
        active_products = Product.objects.filter(is_active=True).count()
        inactive_products = Product.objects.filter(is_active=False).count()
        in_stock_products = Product.objects.filter(status='In Stock').count()
        out_of_stock_products = Product.objects.filter(status='Out of Stock').count()


        stats = {
            'total_products': total_products,
            'active_products': active_products,
            'inactive_products': inactive_products,
            'in_stock_products': in_stock_products,
            'out_of_stock_products': out_of_stock_products
        }

        # Pagination
        paginator = ProductPagination()

        paginated_products = paginator.paginate_queryset(
            products,
            request
        )

        serializer = AdminProductListSerializer(
            paginated_products,
            many=True
        )
        response =paginator.get_paginated_response(serializer.data)
        response.data['stats'] = stats

        return response




    # POST - Add Product

    def post(self, request):

        try:

            # 1. Get normal form data
            data = request.data.dict()

            # 2. Parse images JSON
            images_metadata = json.loads(
                data.get('images', '[]')
            )

            # 3. Parse sizes JSON
            sizes_data = json.loads(
                data.get('sizes', '[]')
            )

            # 4. Attach actual image files
            images = []

            for item in images_metadata:

                image_key = item.get('image_key')

                image_file = request.FILES.get(image_key)

                if not image_file:
                    return Response(
                        {
                            'error': {
                                'images': [
                                    f'{image_key} file is missing.'
                                ]
                            }
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                images.append({
                    'image': image_file,
                    'is_primary': item.get('is_primary', False)
                })

            # 5. Prepare serializer data
            data['images'] = images
            data['sizes'] = sizes_data

            # 6. Validate serializer
            serializer = AdminProductCreateSerializer(
                data=data
            )

            if serializer.is_valid():

                product = serializer.save()

                response_serializer = AdminProductDetailSerializer(
                    product
                )

                return Response(
                    {
                        'message': 'Product created successfully',
                        'data': response_serializer.data
                    },
                    status=status.HTTP_201_CREATED
                )

            return Response(
                {
                    'error': serializer.errors
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        except (json.JSONDecodeError, TypeError, AttributeError):

            return Response(
                {
                    'error': 'Invalid image or variant data.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )
     

    # PUT - Edit Product

    def put(self, request, product_id=None):

        print("========== PUT METHOD CALLED ==========")

        if product_id is None:
            return Response(
                {'error': 'Product ID is required'},
                status=400
            )

        product = self.get_product(product_id)

        if not product:
            return Response(
                {'error': 'Product not found'},
                status=404
            )

        try:
            # Convert QueryDict into normal Python dictionary
            data = request.data.dict()

            # Parse JSON strings
            images_metadata = json.loads(
                request.data.get('images', '[]')
            )

            sizes_data = json.loads(
                request.data.get('sizes', '[]')
            )

            if not isinstance(images_metadata, list):
                raise ValueError('Images must be a list.')

            if not isinstance(sizes_data, list):
                raise ValueError('Sizes must be a list.')

            # Process images
            images = []

            for item in images_metadata:

                if not isinstance(item, dict):
                    raise ValueError('Invalid image data.')

                image_data = {
                    'is_primary': item.get('is_primary', False)
                }

                if item.get('id') is not None:

                    image_data['id'] = item['id']

                elif item.get('image_key'):

                    image_key = item['image_key']
                    image_file = request.FILES.get(image_key)

                    if not image_file:
                        return Response(
                            {
                                'error': {
                                    'images': [
                                        f'{image_key} file is missing.'
                                    ]
                                }
                            },
                            status=400
                        )

                    image_data['image'] = image_file

                else:
                    return Response(
                        {
                            'error': {
                                'images': [
                                    'Image ID or image file is required.'
                                ]
                            }
                        },
                        status=400
                    )

                images.append(image_data)

            # Assign actual Python lists to normal dictionary
            data['images'] = images
            data['sizes'] = sizes_data

            print("DATA TYPE:", type(data))
            print("IMAGES:", data['images'])
            print("SIZES:", data['sizes'])

            # Serializer
            serializer = AdminProductEditSerializer(
                instance=product,
                data=data
            )

            if serializer.is_valid():

                updated_product = serializer.save()

                response_serializer = AdminProductDetailSerializer(
                    updated_product
                )

                return Response(
                    {
                        'message': 'Product updated successfully',
                        'data': response_serializer.data
                    },
                    status=200
                )

            print("SERIALIZER ERRORS:", serializer.errors)

            return Response(
                {'error': serializer.errors},
                status=400
            )

        except (
            json.JSONDecodeError,
            TypeError,
            AttributeError,
            ValueError
        ):

            return Response(
                {'error': 'Invalid image or variant data.'},
                status=400
            )



    # PATCH - Activate / Deactivate Product

    def patch(self, request, product_id=None):

        if product_id is None:
            return Response(
                {'error': 'Product ID is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Get product
        product = self.get_product(product_id)

        if not product:
            return Response(
                {'error': 'Product not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Get is_active value
        is_active = request.data.get('is_active')

        if not isinstance(is_active, bool):
            return Response(
                {
                    'error': {
                        'is_active': [
                            'A valid boolean value is required.'
                        ]
                    }
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Update product status
        product.is_active = is_active

        product.save(update_fields=['is_active', 'updated_at'])

        # Response
        serializer = AdminProductDetailSerializer(product)

        return Response(
            {
                'message': (
                    'Product activated successfully.'
                    if is_active
                    else 'Product deactivated successfully.'
                ),
                'data': serializer.data
            },
            status=status.HTTP_200_OK
        )