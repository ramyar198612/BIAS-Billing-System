
from rest_framework import serializers

from common.mixins import CamelCaseSerializerMixin
from .models import Customer


class CustomerSerializer(
    CamelCaseSerializerMixin,
    serializers.ModelSerializer,
):
    class Meta:
        model = Customer
        fields = [
            "id",
            "name",
            "company",
            "email",
            "mobile",
            "address",
            "state",
            "country",
            "gstin",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError(
                "Customer name is required."
            )
        return value
