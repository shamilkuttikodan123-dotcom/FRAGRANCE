from django.urls import path
from .views import MainBannerView

urlpatterns = [
    path("banners/main/", MainBannerView.as_view()),
    path("banners/main/<int:pk>/", MainBannerView.as_view()),
   
]