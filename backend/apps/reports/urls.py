
from django.urls import path

from .views import MonthlyReportView, MonthlyReportExportView

urlpatterns = [
    path("monthly/", MonthlyReportView.as_view(), name="monthly-report"),
    path(
        "monthly/export/",
        MonthlyReportExportView.as_view(),
        name="monthly-report-export",
    ),
]
