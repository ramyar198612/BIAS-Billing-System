
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def health_check(request):
    return JsonResponse({
        "status": "ok",
        "message": "BIAS API is running successfully."
    })


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/auth/", include("apps.accounts.urls")),
    path("api/customers/", include("apps.customers.urls")),
    path("api/invoices/", include("apps.invoices.urls")),
    path("api/bills/", include("apps.bills.urls")),
    path("api/manual-bills/", include("apps.manual_bills.urls")),
    path("api/quotations/", include("apps.quotations.urls")),
    path("api/reports/", include("apps.reports.urls")),
    path("api/company/", include("apps.company.urls")),
    path("api/email/", include("apps.notifications.urls")),
]
