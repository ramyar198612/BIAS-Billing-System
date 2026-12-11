
from django.contrib import admin

from .models import Customer


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "company",
        "email",
        "mobile",
        "gstin",
        "created_at",
    )

    search_fields = (
        "name",
        "company",
        "email",
        "mobile",
        "gstin",
    )

    list_filter = ("state", "country")
