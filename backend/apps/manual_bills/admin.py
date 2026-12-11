
from django.contrib import admin

from .models import ManualBill


@admin.register(ManualBill)
class ManualBillAdmin(admin.ModelAdmin):
    list_display = (
        "bill_number",
        "bill_date",
        "customer_name",
        "customer_mobile",
        "amount",
        "status",
    )

    search_fields = (
        "bill_number",
        "customer_name",
        "customer_mobile",
    )

    list_filter = (
        "status",
        "bill_date",
    )
