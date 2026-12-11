
from decimal import Decimal

from django.db import transaction
from rest_framework import serializers

from common.mixins import CamelCaseSerializerMixin
from apps.customers.models import Customer
from apps.notifications.models import EmailLog
from apps.notifications.services import send_notification_email

from .models import Quotation, QuotationItem


class QuotationItemSerializer(
    CamelCaseSerializerMixin,
    serializers.ModelSerializer,
):
    class Meta:
        model = QuotationItem
        fields = ["id", "description", "quantity", "rate"]
        read_only_fields = ["id"]


class QuotationSerializer(
    CamelCaseSerializerMixin,
    serializers.ModelSerializer,
):
    customer_id = serializers.PrimaryKeyRelatedField(
        source="customer",
        queryset=Customer.objects.all(),
        write_only=True,
    )

    customer_name = serializers.CharField(
        source="customer.name",
        read_only=True,
    )

    items = QuotationItemSerializer(many=True)

    class Meta:
        model = Quotation
        fields = [
            "id",
            "quotation_number",
            "quotation_date",
            "validity_date",
            "customer_id",
            "customer_name",
            "gst_percent",
            "amount",
            "gst",
            "total_amount",
            "status",
            "notes",
            "items",
        ]

        read_only_fields = [
            "id",
            "quotation_number",
            "amount",
            "gst",
            "total_amount",
        ]

    def validate_items(self, items):
        if not items:
            raise serializers.ValidationError(
                "At least one quotation item is required."
            )

        for item in items:
            if item["quantity"] <= 0:
                raise serializers.ValidationError(
                    "Quantity must be greater than zero."
                )

            if item["rate"] < 0:
                raise serializers.ValidationError(
                    "Rate cannot be negative."
                )

        return items

    @staticmethod
    def save_items(quotation, items):
        quotation.items.all().delete()

        subtotal = Decimal("0.00")

        for item in items:
            QuotationItem.objects.create(
                quotation=quotation,
                **item,
            )

            subtotal += (
                Decimal(str(item["quantity"])) *
                Decimal(str(item["rate"]))
            )

        quotation.amount = subtotal.quantize(Decimal("0.01"))

        gst_percent = Decimal(str(quotation.gst_percent))
        quotation.gst = (
            quotation.amount * gst_percent / Decimal("100")
        ).quantize(Decimal("0.01"))

        quotation.total_amount = (
            quotation.amount + quotation.gst
        ).quantize(Decimal("0.01"))

        quotation.save(
            update_fields=["amount", "gst", "total_amount"]
        )

    @transaction.atomic
    def create(self, validated_data):
        items = validated_data.pop("items")

        quotation = Quotation.objects.create(**validated_data)

        self.save_items(quotation, items)

        if quotation.customer.email:
            transaction.on_commit(
                lambda: send_notification_email(
                    event=EmailLog.Event.QUOTATION_CREATED,
                    recipient=quotation.customer.email,
                    subject=(
                        f"Quotation {quotation.quotation_number} Created"
                    ),
                    message=(
                        f"Dear {quotation.customer.name},\n\n"
                        f"Your quotation {quotation.quotation_number} "
                        "has been created successfully.\n\n"
                        f"Quotation Date: {quotation.quotation_date}\n"
                        f"Valid Until: {quotation.validity_date}\n"
                        f"Subtotal: ₹{quotation.amount}\n"
                        f"GST: ₹{quotation.gst}\n"
                        f"Total Amount: ₹{quotation.total_amount}\n\n"
                        "Thank you."
                    ),
                )
            )

        return quotation

    @transaction.atomic
    def update(self, instance, validated_data):
        old_status = instance.status
        items = validated_data.pop("items", None)

        for key, value in validated_data.items():
            setattr(instance, key, value)

        instance.save()

        if items is not None:
            self.save_items(instance, items)

        if (
            old_status != "Sent"
            and instance.status == "Sent"
            and instance.customer.email
        ):
            transaction.on_commit(
                lambda: send_notification_email(
                    event=EmailLog.Event.QUOTATION_SENT,
                    recipient=instance.customer.email,
                    subject=(
                        f"Quotation {instance.quotation_number} Sent"
                    ),
                    message=(
                        f"Dear {instance.customer.name},\n\n"
                        f"Your quotation {instance.quotation_number} "
                        "has been sent to you.\n\n"
                        f"Valid Until: {instance.validity_date}\n"
                        f"Total Amount: ₹{instance.total_amount}\n\n"
                        "Thank you."
                    ),
                )
            )

        return instance
