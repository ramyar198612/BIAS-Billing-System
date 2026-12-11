
from django.db import models
from django.utils import timezone

from apps.customers.models import Customer
from decimal import Decimal

class Invoice(models.Model):

    class PaymentStatus(models.TextChoices):
        PAID = "Paid", "Paid"
        PARTIALLY_PAID = "Partially Paid", "Partially Paid"
        UNPAID = "Unpaid", "Unpaid"

    invoice_number = models.CharField(
        max_length=30, unique=True, blank=True
    )
    invoice_date = models.DateField(default=timezone.now)
    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        related_name="invoices",
    )

    email = models.EmailField(blank=True)
    mobile = models.CharField(max_length=20, blank=True)
    address = models.TextField(blank=True)
    country = models.CharField(max_length=100, default="India")
    payment_info = models.TextField(blank=True)

    gst_percent = models.DecimalField(
        max_digits=5, decimal_places=2, default=0
    )
    amount = models.DecimalField(
        max_digits=14, decimal_places=2, default=0
    )
    gst = models.DecimalField(
        max_digits=14, decimal_places=2, default=0
    )
    total_amount = models.DecimalField(
        max_digits=14, decimal_places=2, default=0
    )
    paid_amount = models.DecimalField(
        max_digits=14, decimal_places=2, default=0
    )
    status = models.CharField(
        max_length=20,
        choices=PaymentStatus.choices,
        default=PaymentStatus.UNPAID,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-invoice_date", "-id"]

    def save(self, *args, **kwargs):
        if not self.invoice_number:
            year = timezone.localdate().year
            prefix = f"INV-{year}-"
            last = (
                Invoice.objects
                .filter(invoice_number__startswith=prefix)
                .order_by("-id")
                .first()
            )
            number = 1 if not last else int(
                last.invoice_number.rsplit("-", 1)[-1]
            ) + 1
            self.invoice_number = f"{prefix}{number:04d}"

        self.gst = (
    Decimal(str(self.amount)) *
    Decimal(str(self.gst_percent)) /
    Decimal("100")
).quantize(Decimal("0.01"))

        self.total_amount = self.amount + self.gst

        if self.paid_amount >= self.total_amount and self.total_amount > 0:
            self.status = self.PaymentStatus.PAID
        elif self.paid_amount > 0:
            self.status = self.PaymentStatus.PARTIALLY_PAID
        else:
            self.status = self.PaymentStatus.UNPAID

        super().save(*args, **kwargs)

    def __str__(self):
        return self.invoice_number


class InvoiceItem(models.Model):
    invoice = models.ForeignKey(
        Invoice,
        on_delete=models.CASCADE,
        related_name="items",
    )
    description = models.CharField(max_length=255)
    quantity = models.DecimalField(max_digits=12, decimal_places=2)
    rate = models.DecimalField(max_digits=14, decimal_places=2)

    @property
    def line_total(self):
        return self.quantity * self.rate

    def __str__(self):
        return self.description
