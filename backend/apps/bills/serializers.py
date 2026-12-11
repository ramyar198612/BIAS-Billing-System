
from decimal import Decimal

from django.db import transaction
from rest_framework import serializers

from common.mixins import CamelCaseSerializerMixin
from apps.customers.models import Customer
from apps.invoices.models import Invoice
from apps.notifications.models import EmailLog
from apps.notifications.services import send_notification_email

from .models import Bill, BillItem


class BillItemSerializer(
    CamelCaseSerializerMixin,
    serializers.ModelSerializer,
):
    class Meta:
        model = BillItem
        fields = ["id", "description", "quantity", "rate"]
        read_only_fields = ["id"]


class BillSerializer(
    CamelCaseSerializerMixin,
    serializers.ModelSerializer,
):
    customer_id = serializers.PrimaryKeyRelatedField(
        source="customer",
        queryset=Customer.objects.all(),
        write_only=True,
        required=False,
    )

    invoice_id = serializers.PrimaryKeyRelatedField(
        source="invoice",
        queryset=Invoice.objects.all(),
        write_only=True,
        required=False,
    )

    customer_name = serializers.CharField(
        source="customer.name",
        read_only=True,
    )

    invoice_number = serializers.CharField(
        source="invoice.invoice_number",
        read_only=True,
        allow_null=True,
    )

    payment_amount = serializers.DecimalField(
        max_digits=14,
        decimal_places=2,
        write_only=True,
        required=False,
    )

    items = BillItemSerializer(many=True, required=False)

    class Meta:
        model = Bill
        fields = [
            "id",
            "bill_number",
            "bill_date",
            "customer_id",
            "customer_name",
            "invoice_id",
            "invoice_number",
            "payment_amount",
            "notes",
            "gst_percent",
            "amount",
            "gst",
            "total_amount",
            "paid_amount",
            "status",
            "items",
        ]

        read_only_fields = [
            "id",
            "bill_number",
            "amount",
            "gst",
            "total_amount",
            "status",
        ]

    def validate_items(self, items):
        if not items:
            raise serializers.ValidationError(
                "At least one bill item is required."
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

    def validate(self, attrs):
        invoice = attrs.get("invoice")

        if invoice:
            payment_amount = attrs.get("payment_amount")

            if payment_amount is None or payment_amount <= 0:
                raise serializers.ValidationError({
                    "payment_amount":
                        "Enter a payment amount greater than zero."
                })

            if "items" in attrs:
                raise serializers.ValidationError({
                    "items":
                        "Payment items are generated automatically."
                })

        else:
            if "payment_amount" in attrs:
                raise serializers.ValidationError({
                    "invoice_id":
                        "An invoice is required for payment entry."
                })

            if not attrs.get("customer"):
                raise serializers.ValidationError({
                    "customer_id": "Customer is required."
                })

            if not attrs.get("items"):
                raise serializers.ValidationError({
                    "items": "At least one bill item is required."
                })

        return attrs

    def _save_items(self, bill, items):
        bill.items.all().delete()
        subtotal = Decimal("0.00")

        for item in items:
            BillItem.objects.create(
                bill=bill,
                **item,
            )

            subtotal += item["quantity"] * item["rate"]

        bill.amount = subtotal
        bill.save()

    def _send_bill_email(self, bill):
        recipient = bill.customer.email

        transaction.on_commit(
            lambda: send_notification_email(
                event=EmailLog.Event.BILL_CREATED,
                recipient=recipient,
                subject=f"Bill {bill.bill_number} Created",
                message=(
                    f"Dear {bill.customer.name},\n\n"
                    f"Your bill {bill.bill_number} "
                    "has been created successfully.\n\n"
                    f"Bill Date: {bill.bill_date}\n"
                    f"Subtotal: ₹{bill.amount}\n"
                    f"GST: ₹{bill.gst}\n"
                    f"Total Amount: ₹{bill.total_amount}\n\n"
                    "Thank you."
                ),
            )
        )

    @transaction.atomic
    def create(self, validated_data):
        items = validated_data.pop("items", None)
        invoice = validated_data.pop("invoice", None)

        # New Invoice Payment Entry
        if invoice:
            payment_amount = validated_data.pop("payment_amount")

            # Lock invoice to prevent simultaneous overpayment.
            invoice = Invoice.objects.select_for_update().get(
                pk=invoice.pk
            )

            pending_amount = (
                invoice.total_amount - invoice.paid_amount
            )

            if payment_amount > pending_amount:
                raise serializers.ValidationError({
                    "payment_amount": (
                        f"Payment exceeds pending amount "
                        f"₹{pending_amount}."
                    )
                })

            bill = Bill.objects.create(
                invoice=invoice,
                customer=invoice.customer,
                bill_date=validated_data.get(
                    "bill_date",
                    invoice.invoice_date,
                ),
                notes=validated_data.get("notes", ""),
                gst_percent=Decimal("0.00"),
                amount=payment_amount,
                paid_amount=payment_amount,
            )

            BillItem.objects.create(
                bill=bill,
                description=(
                    f"Payment against Invoice "
                    f"{invoice.invoice_number}"
                ),
                quantity=Decimal("1.00"),
                rate=payment_amount,
            )

            invoice.paid_amount += payment_amount
            invoice.save()

            self._send_bill_email(bill)

            return bill

        # Existing normal Bill Creation
        bill = Bill.objects.create(**validated_data)
        self._save_items(bill, items)

        self._send_bill_email(bill)

        return bill

    @transaction.atomic
    def update(self, instance, validated_data):
        if instance.invoice_id:
            raise serializers.ValidationError(
                "Invoice payment bills cannot be edited directly."
            )

        items = validated_data.pop("items", None)

        for key, value in validated_data.items():
            setattr(instance, key, value)

        instance.save()

        if items is not None:
            self._save_items(instance, items)

        return instance
