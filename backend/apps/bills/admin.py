
from django.contrib import admin

from .models import Bill, BillItem


class BillItemInline(admin.TabularInline):
    model = BillItem
    extra = 1


@admin.register(Bill)
class BillAdmin(admin.ModelAdmin):
    list_display = (
        "bill_number",
        "bill_date",
        "customer",
        "amount",
        "gst",
        "total_amount",
        "status",
    )
    search_fields = (
        "bill_number",
        "customer__name",
    )
    list_filter = ("status", "bill_date")
    inlines = [BillItemInline]


@admin.register(BillItem)
class BillItemAdmin(admin.ModelAdmin):
    list_display = (
        "bill",
        "description",
        "quantity",
        "rate",
    )
