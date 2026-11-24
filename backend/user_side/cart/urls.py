from django.urls import path

from .views import (
    AddToCartView,
    UserCartView,
    UpdateCartItemView,
    RemoveCartItemView
)


urlpatterns = [

    path('cart/add/',AddToCartView.as_view(),name='add-to-cart' ),

    path('cart/', UserCartView.as_view(), name='user-cart' ),

    path('cart/update/<int:item_id>/', UpdateCartItemView.as_view(), name='update-cart-item'),

    path('cart/remove/<int:item_id>/', RemoveCartItemView.as_view(),name='remove-cart-item' ),

]