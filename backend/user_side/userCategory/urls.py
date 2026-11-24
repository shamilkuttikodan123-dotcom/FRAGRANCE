from django.urls import path
from .views import PublicCategoryView

urlpatterns = [
    path('categories/', PublicCategoryView.as_view(), name='public-categories'),
]