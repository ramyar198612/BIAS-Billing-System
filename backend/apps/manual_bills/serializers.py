
from rest_framework import serializers

from common.mixins import CamelCaseSerializerMixin
from .models import ManualBill


class ManualBillSerializer(
    CamelCaseSerializerMixin,
    serializers.ModelSerializer,
):
    class Meta:
        model = ManualBill
        fields = [
            "id",
            "bill_number",
            "bill_date",
            "customer",
            "customer_name",
            "customer_mobile",
            "description",
            "amount",
            "status",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Amount must be greater than zero."
            )
        return value

    def validate_bill_number(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Bill number is required."
            )

        return value

    def validate(self, attrs):
        if not attrs.get("customer_name") and not attrs.get("customer"):
            raise serializers.ValidationError(
                "Customer name is required."
            )
        return attrs
