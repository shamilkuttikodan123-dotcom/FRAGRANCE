from django.urls import path
from .views import CategoryView


urlpatterns = [

    # Display and Add Category
    path('category/', CategoryView.as_view(), name='category-list-create'),

    # Edit and Delete Category
    path('category/<int:pk>/', CategoryView.as_view(), name='category-detail'),

]