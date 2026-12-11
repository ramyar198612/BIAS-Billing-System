
from django.contrib import admin

from .models import EmailLog


@admin.register(EmailLog)
class EmailLogAdmin(admin.ModelAdmin):
    list_display = (
        "event",
        "recipient",
        "subject",
        "status",
        "created_at",
    )
    list_filter = ("event", "status", "created_at")
    search_fields = ("recipient", "subject", "body")
    readonly_fields = (
        "event",
        "recipient",
        "subject",
        "body",
        "status",
        "error",
        "created_at",
    )

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False
