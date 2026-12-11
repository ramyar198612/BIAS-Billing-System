
from django.contrib import admin

from .models import Quotation, QuotationItem


class QuotationItemInline(admin.TabularInline):
    model = QuotationItem
    extra = 1


@admin.register(Quotation)
class QuotationAdmin(admin.ModelAdmin):
    list_display = (
        "quotation_number",
        "quotation_date",
        "validity_date",
        "customer",
        "total_amount",
        "status",
    )
    search_fields = (
        "quotation_number",
        "customer__name",
    )
    list_filter = (
        "status",
        "quotation_date",
    )
    inlines = [QuotationItemInline]


@admin.register(QuotationItem)
class QuotationItemAdmin(admin.ModelAdmin):
    list_display = (
        "quotation",
        "description",
        "quantity",
        "rate",
    )
