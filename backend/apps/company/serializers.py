
from rest_framework import serializers

from common.mixins import CamelCaseSerializerMixin
from .models import CompanySettings


class CompanySettingsSerializer(
    CamelCaseSerializerMixin,
    serializers.ModelSerializer,
):
    class Meta:
        model = CompanySettings
        fields = [
            "id",
            "business_name",
            "logo",
            "address",
            "state",
            "website",
            "email",
            "mobile",
            "gstin",
            "cin",
            "bank_name",
            "account_name",
            "account_number",
            "ifsc_code",
            "branch",
            "upi_id",
            "payment_info",
            "updated_at",
        ]
        read_only_fields = ["id", "updated_at"]
