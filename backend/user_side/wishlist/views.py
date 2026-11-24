
from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status

from .models import Wishlist, WishlistItem
from .serializers import (
    WishlistSerializer,
    AddToWishlistSerializer
)
from django.db.models import Prefetch
from admin_side.products.models import Product, ProductSize
from admin_side.products.models import Product
from user_side.cart.models import Cart, CartItem

# Common Wishlist Response Helper
class WishlistHelper:

    @staticmethod
    def get_wishlist_response(wishlist):

        active_wishlist_items = (
            WishlistItem.objects
            .filter(
                product__is_active=True,
                product__category__status="Active"
            )
            .select_related(
                "product",
                "product__category"
            )
            .prefetch_related(
                "product__images",
                Prefetch(
                    "product__sizes",
                    queryset=ProductSize.objects.filter(
                        is_active=True
                    ).order_by("-is_primary", "id")
                )
            )
        )

        wishlist = (
            Wishlist.objects
            .prefetch_related(
                Prefetch(
                    "items",
                    queryset=active_wishlist_items
                )
            )
            .get(id=wishlist.id)
        )

        serializer = WishlistSerializer(wishlist)

        return serializer.data



# 1. Fetch Wishlist
class WishlistView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        wishlist = Wishlist.objects.filter(
            user=request.user
        ).first()

        if not wishlist:
            return Response(
                {
                    "message": "Your wishlist is empty.",
                    "wishlist": None
                },
                status=status.HTTP_200_OK
            )

        return Response(
            {
                "message": "Wishlist fetched successfully.",
                "wishlist": WishlistHelper.get_wishlist_response(
                    wishlist
                )
            },
            status=status.HTTP_200_OK
        )


# 2. Add Product To Wishlist
class AddToWishlistView(APIView):

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):

        serializer = AddToWishlistSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        product_id = serializer.validated_data["product_id"]

        product = Product.objects.select_for_update().filter(
            id=product_id,
            is_active=True,
            category__status="Active"
        ).first()

        if not product:
            return Response(
                {
                    "message": "Product is unavailable."
                },
                status=status.HTTP_404_NOT_FOUND
            )

        # Check whether product already exists in cart

        cart_item_exists = CartItem.objects.filter(
            cart__user=request.user,
            product_size__product=product
        ).exists()

        if cart_item_exists:
            return Response(
                {
                    "message": "This product is already in your cart."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        wishlist, created = Wishlist.objects.get_or_create(
            user=request.user
        )

        wishlist_item, item_created = WishlistItem.objects.get_or_create(
            wishlist=wishlist,
            product=product
        )

        if not item_created:
            return Response(
                {
                    "message": "Product is already in your wishlist.",
                    "wishlist": WishlistHelper.get_wishlist_response(
                        wishlist
                    )
                },
                status=status.HTTP_200_OK
            )

        return Response(
            {
                "message": "Product added to wishlist successfully.",
                "wishlist": WishlistHelper.get_wishlist_response(
                    wishlist
                )
            },
            status=status.HTTP_201_CREATED
        )


# 3. Remove Product From Wishlist
class RemoveFromWishlistView(APIView):

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def delete(self, request, product_id):

        wishlist = get_object_or_404(
            Wishlist,
            user=request.user
        )

        wishlist_item = get_object_or_404(
            WishlistItem.objects.select_for_update(),
            wishlist=wishlist,
            product_id=product_id
        )

        wishlist_item.delete()

        return Response(
            {
                "message": "Product removed from wishlist successfully.",
                "wishlist": WishlistHelper.get_wishlist_response(
                    wishlist
                )
            },
            status=status.HTTP_200_OK
        )
