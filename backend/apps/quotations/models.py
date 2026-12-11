
from decimal import Decimal

from django.db import models
from django.utils import timezone

from apps.customers.models import Customer


class Quotation(models.Model):

    class Status(models.TextChoices):
        DRAFT = "Draft", "Draft"
        SENT = "Sent", "Sent"
        ACCEPTED = "Accepted", "Accepted"
        REJECTED = "Rejected", "Rejected"
        EXPIRED = "Expired", "Expired"

    quotation_number = models.CharField(
        max_length=30, unique=True, blank=True
    )
    quotation_date = models.DateField(default=timezone.now)
    validity_date = models.DateField()

    customer = models.ForeignKey(
        Customer,
        on_delete=models.PROTECT,
        related_name="quotations",
    )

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

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT,
    )
    notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-quotation_date", "-id"]

    def save(self, *args, **kwargs):
        if not self.quotation_number:
            year = timezone.localdate().year
            prefix = f"QUO-{year}-"

            last = (
                Quotation.objects
                .filter(quotation_number__startswith=prefix)
                .order_by("-id")
                .first()
            )

            number = 1 if not last else int(
                last.quotation_number.rsplit("-", 1)[-1]
            ) + 1

            self.quotation_number = f"{prefix}{number:04d}"

        self.amount = Decimal(str(self.amount))
        self.gst_percent = Decimal(str(self.gst_percent))

        self.gst = (
            self.amount * self.gst_percent / Decimal("100")
        ).quantize(Decimal("0.01"))

        self.total_amount = (
            self.amount + self.gst
        ).quantize(Decimal("0.01"))

        if self.validity_date < timezone.localdate():
            if self.status in [self.Status.DRAFT, self.Status.SENT]:
                self.status = self.Status.EXPIRED

        if kwargs.get("update_fields") is not None:
            update_fields = set(kwargs["update_fields"])
            update_fields.update({
                "gst",
                "total_amount",
                "status",
                "updated_at",
            })
            kwargs["update_fields"] = update_fields

        super().save(*args, **kwargs)

    def __str__(self):
        return self.quotation_number


class QuotationItem(models.Model):
    quotation = models.ForeignKey(
        Quotation,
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
