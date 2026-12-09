"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path,include
from rest_framework_simplejwt.views import TokenRefreshView

urlpatterns = [
    path('admin/',include('admin_side.admin_auth.urls')),
    path('admin/',include('admin_side.customers.urls')),
    path('admin/', include('admin_side.category.urls')),
    path('admin/', include('admin_side.products.urls')),
    path('admin/', include('admin_side.order_management.urls')),
    path('admin/', include('admin_side.returns.urls')),
    path('admin/', include('admin_side.review_management.urls')),
    path('admin/', include('admin_side.coupons.urls')),
    path('admin/', include('admin_side.referral.urls')),
    path('admin/', include('admin_side.dashboard.urls')),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    # path('admin/', admin.site.urls),
    path('', include('user_side.home.urls')),
    path('user/',include('user_side.authentication.urls')),
    path('user/',include('user_side.Address_book.urls')),
    path('user/',include('user_side.userCategory.urls')),
    path('user/',include('user_side.user_product.urls')),
    path('user/',include('user_side.cart.urls')),
    path('user/',include('user_side.wishlist.urls')),
    path('user/',include('user_side.checkout.urls')),
    path('user/',include('user_side.orders.urls')),
    path('user/',include('user_side.reviews.urls')),
    path('user/',include('user_side.wallet.urls')),
    path('user/',include('user_side.coupon.urls')),








    ]
