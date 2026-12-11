
from decimal import Decimal

from django.db import transaction
from rest_framework import serializers

from common.mixins import CamelCaseSerializerMixin
from apps.customers.models import Customer
from apps.notifications.models import EmailLog
from apps.notifications.services import send_notification_email

from .models import Invoice, InvoiceItem


class InvoiceItemSerializer(
    CamelCaseSerializerMixin,
    serializers.ModelSerializer,
):
    class Meta:
        model = InvoiceItem
        fields = ["id", "description", "quantity", "rate"]
        read_only_fields = ["id"]


class InvoiceSerializer(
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

    items = InvoiceItemSerializer(many=True)

    class Meta:
        model = Invoice
        fields = [
            "id", "invoice_number", "invoice_date",
            "customer_id", "customer_name",
            "email", "mobile", "address", "country",
            "payment_info", "gst_percent",
            "amount", "gst", "total_amount",
            "paid_amount", "status", "items",
        ]

        read_only_fields = [
            "id", "invoice_number", "amount",
            "gst", "total_amount", "status",
        ]

    def validate_items(self, items):
        if not items:
            raise serializers.ValidationError(
                "At least one invoice item is required."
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

    def _save_items(self, invoice, items):
        invoice.items.all().delete()
        subtotal = Decimal("0.00")

        for item in items:
            InvoiceItem.objects.create(
                invoice=invoice,
                **item,
            )
            subtotal += item["quantity"] * item["rate"]

        invoice.amount = subtotal
        invoice.save()

    @transaction.atomic
    def create(self, validated_data):
        items = validated_data.pop("items")

        invoice = Invoice.objects.create(**validated_data)
        self._save_items(invoice, items)

        recipient = invoice.email or invoice.customer.email

        transaction.on_commit(
            lambda: send_notification_email(
                event=EmailLog.Event.INVOICE_CREATED,
                recipient=recipient,
                subject=f"Invoice {invoice.invoice_number} Created",
                message=(
                    f"Dear {invoice.customer.name},\n\n"
                    f"Your invoice {invoice.invoice_number} "
                    "has been created successfully.\n\n"
                    f"Invoice Date: {invoice.invoice_date}\n"
                    f"Subtotal: ₹{invoice.amount}\n"
                    f"GST: ₹{invoice.gst}\n"
                    f"Total Amount: ₹{invoice.total_amount}\n\n"
                    "Thank you."
                ),
            )
        )

        return invoice

    @transaction.atomic
    def update(self, instance, validated_data):
        old_status = instance.status
        items = validated_data.pop("items", None)

        for key, value in validated_data.items():
            setattr(instance, key, value)

        instance.save()

        if items is not None:
            self._save_items(instance, items)

        new_status = instance.status

        if old_status != new_status:
            recipient = instance.email or instance.customer.email

            transaction.on_commit(
                lambda: send_notification_email(
                    event=EmailLog.Event.PAYMENT_UPDATED,
                    recipient=recipient,
                    subject=f"Invoice {instance.invoice_number} Payment Update",
                    message=(
                        f"Dear {instance.customer.name},\n\n"
                        f"Your invoice {instance.invoice_number} "
                        "payment status has been updated.\n\n"
                        f"Previous Status: {old_status}\n"
                        f"Current Status: {new_status}\n"
                        f"Total Amount: ₹{instance.total_amount}\n"
                        f"Paid Amount: ₹{instance.paid_amount}\n\n"
                        "Thank you."
                    ),
                )
            )

        return instance
