from django.urls import path
from .views import AdminSalesReportAPIView,AdminDashboardAPIView

urlpatterns = [
    path(
        "sales-report/",
        AdminSalesReportAPIView.as_view(),
        name="admin-sales-report"
    ),
       path(
        "dashboard/",
        AdminDashboardAPIView.as_view(),
        name="admin-dashboard"
    ),
]