from django.urls import path
from .views import AdminProductView


urlpatterns = [

    # Product List / Create
    path('product/',AdminProductView.as_view(),name='admin-product-list-create'),

    # Product Details / Update
    path('product/<int:product_id>/',AdminProductView.as_view(),name='admin-product-detail-update'),

]