from django.urls import path

from .views import UserProductListView,UserProductDetailView,NewArrivalsView,BestSellersView


urlpatterns = [

    path('category/<int:category_id>/products/',UserProductListView.as_view(),name='category-products' ),
        # Global Products
    path(
        'products/',
        UserProductListView.as_view(),
        name='global-products'
    ),
    path('products/<int:product_id>/', UserProductDetailView.as_view(), name='user-product-detail' ),
    path('products/new-arrivals/',NewArrivalsView.as_view(), name='new-arrivals'),
    path(
    'products/best-sellers/',
    BestSellersView.as_view(),
    name='best-sellers'
),

]