from django.urls import path
from .views import MainBannerView,FragranceSectionView

urlpatterns = [
    path("banners/main/", MainBannerView.as_view()),
    path("banners/main/<int:pk>/", MainBannerView.as_view()),
    path(
        "fragrance-sections/",
        FragranceSectionView.as_view(),
        name="fragrance-sections"
    ),
   
]