
from django.db import transaction
from django.db.models import Prefetch
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

from .models import Wishlist, WishlistItem

from .serializers import (
    WishlistSerializer,
    AddToWishlistSerializer
)

from admin_side.products.models import ProductSize

from user_side.cart.models import CartItem

from user_side.authentication.permission import IsCustomUser


class WishlistHelper:

    @staticmethod
    def get_wishlist_response(wishlist):

        wishlist_items = (
            WishlistItem.objects
            .select_related(
                "product_size",
                "product_size__product",
                "product_size__product__category"
            )
            .prefetch_related(
                "product_size__product__images",
                Prefetch(
                    "product_size__product__sizes",
                    queryset=ProductSize.objects.all().order_by(
                        "-is_primary",
                        "id"
                    )
                )
            )
        )

        wishlist = (
            Wishlist.objects
            .prefetch_related(
                Prefetch(
                    "items",
                    queryset=wishlist_items
                )
            )
            .get(id=wishlist.id)
        )

        serializer = WishlistSerializer(wishlist)

        return serializer.data


# 1. Fetch Wishlist
class WishlistView(APIView):

    permission_classes = [IsCustomUser]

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


# 2. Add Product Variant To Wishlist
class AddToWishlistView(APIView):

    permission_classes = [IsCustomUser]

    @transaction.atomic
    def post(self, request):

        serializer = AddToWishlistSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        product_size_id = serializer.validated_data[
            "product_size_id"
        ]

        product_size = ProductSize.objects.select_for_update().select_related(
            "product",
            "product__category"
        ).filter(
            id=product_size_id,
            is_active=True,
            product__is_active=True,
            product__category__status="Active"
        ).first()

        if not product_size:

            return Response(
                {
                    "message": "Product variant is unavailable."
                },
                status=status.HTTP_404_NOT_FOUND
            )

        # Check whether the same variant already exists in cart
        cart_item_exists = CartItem.objects.filter(
            cart__user=request.user,
            product_size=product_size
        ).exists()

        if cart_item_exists:

            return Response(
                {
                    "message": "This variant is already in your cart."
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        wishlist, created = Wishlist.objects.get_or_create(
            user=request.user
        )

        # Check whether the same variant already exists in wishlist
        wishlist_item, item_created = WishlistItem.objects.get_or_create(
            wishlist=wishlist,
            product_size=product_size
        )

        if not item_created:

            return Response(
                {
                    "message": "This variant is already in your wishlist.",
                    "wishlist": WishlistHelper.get_wishlist_response(
                        wishlist
                    )
                },
                status=status.HTTP_200_OK
            )

        return Response(
            {
                "message": "Product variant added to wishlist successfully.",
                "wishlist": WishlistHelper.get_wishlist_response(
                    wishlist
                )
            },
            status=status.HTTP_201_CREATED
        )


# 3. Remove Product Variant From Wishlist
class RemoveFromWishlistView(APIView):

    permission_classes = [IsCustomUser]

    @transaction.atomic
    def delete(self, request, product_size_id):

        wishlist = get_object_or_404(
            Wishlist,
            user=request.user
        )

        wishlist_item = get_object_or_404(
            WishlistItem.objects.select_for_update(),
            wishlist=wishlist,
            product_size_id=product_size_id
        )

        wishlist_item.delete()

        return Response(
            {
                "message": "Product variant removed from wishlist successfully.",
                "wishlist": WishlistHelper.get_wishlist_response(
                    wishlist
                )
            },
            status=status.HTTP_200_OK
        )
