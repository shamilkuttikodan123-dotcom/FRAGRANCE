
from django.db import transaction
from django.db.models import Sum, Q
from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from .models import Cart, CartItem
from .serializers import CartSerializer
from user_side.wishlist.models import WishlistItem
from admin_side.products.models import Product, ProductSize


class CartHelper:

    @staticmethod
    def get_max_quantity(product, product_size):

        available_stock = product_size.stock_quantity

        max_purchase = product.max_purchase_quantity

        if max_purchase is None:
            return available_stock

        return min(available_stock, max_purchase)

    @staticmethod
    def get_cart_response(cart):

        cart = Cart.objects.prefetch_related(
            'items__product',
            'items__product_size',
            'items__product__images'
        ).get(id=cart.id)

        serializer = CartSerializer(cart)

        return serializer.data


# ==========================================
# ADD TO CART
# ==========================================


class AddToCartView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        product_id = request.data.get('product_id')
        product_size_id = request.data.get('product_size_id')
        quantity = request.data.get('quantity', 1)

        # 1. Validate quantity

        try:
            quantity = int(quantity)

            if quantity < 1:
                raise ValueError

        except (TypeError, ValueError):
            return Response(
                {'message': 'Quantity must be at least 1.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 2. Get active product

        product = get_object_or_404(
            Product.objects.filter(
                is_active=True,
                category__status='Active'
            ),
            id=product_id
        )

        # 3. Get selected active size

        product_size = get_object_or_404(
            ProductSize.objects.filter(
                product=product,
                is_active=True
            ),
            id=product_size_id
        )

        with transaction.atomic():

            # 4. Lock the product row to serialize
            # simultaneous cart additions for this product

            product = get_object_or_404(
                Product.objects.select_for_update().filter(
                    is_active=True,
                    category__status='Active'
                ),
                id=product_id
            )

            # Re-fetch and lock selected variant

            product_size = get_object_or_404(
                ProductSize.objects.select_for_update().filter(
                    product=product,
                    is_active=True
                ),
                id=product_size_id
            )

            # 5. Check selected variant stock

            if product_size.stock_quantity < 1:
                return Response(
                    {'message': 'This product size is out of stock.'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # 6. Create cart if it does not exist

            cart, created = Cart.objects.get_or_create(
                user=request.user
            )

            # 7. Find existing item of same variant

            cart_item = CartItem.objects.select_for_update().filter(
                cart=cart,
                product=product,
                product_size=product_size
            ).first()

            # 8. Calculate total quantity of all variants
            # belonging to this product

            existing_quantity = CartItem.objects.filter(
                cart=cart,
                product=product
            ).aggregate(
                total=Sum('quantity')
            )['total'] or 0

            new_total_quantity = existing_quantity + quantity

            # 9. Product-level purchase limit

            max_purchase = product.max_purchase_quantity

            if (
                max_purchase is not None
                and new_total_quantity > max_purchase
            ):
                return Response(
                    {
                    'message': (
                        f'You can purchase only {max_purchase} '
                        f'quantities of {product.product_name}.'
                    )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # 10. Variant stock validation and save

            if cart_item:

                new_quantity = cart_item.quantity + quantity

                if new_quantity > product_size.stock_quantity:
                    return Response(
                        {
                            'message': (
                                f'Only {product_size.stock_quantity} '
                                'quantity is available for this size.'
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                cart_item.quantity = new_quantity
                cart_item.save()

            else:

                if quantity > product_size.stock_quantity:
                    return Response(
                        {
                            'message': (
                                f'Only {product_size.stock_quantity} '
                                'quantity is available for this size.'
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                CartItem.objects.create(
                    cart=cart,
                    product=product,
                    product_size=product_size,
                    quantity=quantity
                )

                # 11. Remove product from wishlist after
                # successful cart addition

            wishlist_item = WishlistItem.objects.filter(
                wishlist__user=request.user,
                product=product
            )

            wishlist_removed = wishlist_item.exists()

            wishlist_item.delete()

        return Response(
            {
                'message': 'Product added to cart successfully.',
                'wishlist_removed': wishlist_removed,
                'cart': CartHelper.get_cart_response(cart)
            },
            status=status.HTTP_200_OK
        )


# ==========================================
# VIEW CART
# ==========================================


class UserCartView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        # 1. Get user's existing cart

        cart = Cart.objects.filter(
            user=request.user
        ).first()

        if not cart:
            return Response(
                {
                    'message': 'Your cart is empty.',
                    'cart': None
                },
                status=status.HTTP_200_OK
            )

        # 2. Find and permanently remove unavailable items

        CartItem.objects.filter(
            cart=cart
        ).filter(
            Q(product__is_active=False) |
            ~Q(product__category__status='Active') |
            Q(product_size__is_active=False)
        ).delete()

        # 3. Return updated cart

        return Response(
            {
                'message': 'Cart fetched successfully.',
                'cart': CartHelper.get_cart_response(cart)
            },
            status=status.HTTP_200_OK
        )

# ==========================================
# UPDATE CART ITEM QUANTITY
# ==========================================

class UpdateCartItemView(APIView):

    permission_classes = [IsAuthenticated]

    def patch(self, request, item_id):

        quantity = request.data.get('quantity')

        # 1. Validate quantity

        try:
            quantity = int(quantity)

            if quantity < 1:
                raise ValueError

        except (TypeError, ValueError):
            return Response(
                {'message': 'Quantity must be at least 1.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # 2. Get user's cart

        cart = get_object_or_404(
            Cart,
            user=request.user
        )

        with transaction.atomic():

            # 3. Lock cart item

            cart_item = get_object_or_404(
                CartItem.objects.select_for_update(),
                id=item_id,
                cart=cart
            )

            # 4. Lock product and selected variant

            product = Product.objects.select_for_update().get(
                id=cart_item.product_id
            )

            product_size = ProductSize.objects.select_for_update().get(
                id=cart_item.product_size_id,
                product=product
            )

            # 5. Check variant stock

            if product_size.stock_quantity <= 0:
                return Response(
                    {
                        'message': 'This product size is out of stock.'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # 6. Validate quantity against available stock

            if cart_item.quantity > product_size.stock_quantity:

                # Allow only reducing the existing quantity

                if quantity >= cart_item.quantity:
                    return Response(
                        {
                            'message': (
                                f'Only {product_size.stock_quantity} '
                                'quantity is currently available. '
                                'Please reduce your cart quantity.'
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

            elif quantity > product_size.stock_quantity:

                return Response(
                    {
                        'message': (
                            f'Only {product_size.stock_quantity} '
                            'quantity is available for this size.'
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # 7. Calculate other variants quantity

            existing_quantity = CartItem.objects.filter(
                cart=cart,
                product=product
            ).exclude(
                id=cart_item.id
            ).aggregate(
                total=Sum('quantity')
            )['total'] or 0

            new_total_quantity = existing_quantity + quantity

            # 8. Product-level purchase limit

            max_purchase = product.max_purchase_quantity

            if (
                max_purchase is not None
                and new_total_quantity > max_purchase
            ):
                return Response(
                    {
                        'message': (
                            f'You can purchase only {max_purchase} '
                            f'quantities of {product.product_name}.'
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # 9. Update quantity

            cart_item.quantity = quantity
            cart_item.save()

        return Response(
            {
                'message': 'Cart quantity updated successfully.',
                'cart': CartHelper.get_cart_response(cart)
            },
            status=status.HTTP_200_OK
        )


# ==========================================
# REMOVE CART ITEM
# ==========================================

class RemoveCartItemView(APIView):

    permission_classes = [IsAuthenticated]

    def delete(self, request, item_id):

        cart = get_object_or_404(
            Cart,
            user=request.user
        )

        cart_item = get_object_or_404(
            CartItem,
            id=item_id,
            cart=cart
        )

        cart_item.delete()

        return Response(
            {
                'message': 'Product removed from cart successfully.',
                'cart': CartHelper.get_cart_response(cart)
            },
            status=status.HTTP_200_OK
        )
