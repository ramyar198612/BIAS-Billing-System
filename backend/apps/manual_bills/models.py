
from django.db import models
from django.utils import timezone


class ManualBill(models.Model):

    class PaymentStatus(models.TextChoices):
        PAID = "Paid", "Paid"
        PARTIALLY_PAID = "Partially Paid", "Partially Paid"
        UNPAID = "Unpaid", "Unpaid"

    bill_number = models.CharField(max_length=50, unique=True)
    bill_date = models.DateField(default=timezone.now)

    customer = models.ForeignKey(
        "customers.Customer",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="manual_bills",
    )

    customer_name = models.CharField(max_length=200)
    customer_mobile = models.CharField(max_length=20, blank=True)
    description = models.TextField()
    amount = models.DecimalField(
        max_digits=14,
        decimal_places=2,
    )

    status = models.CharField(
        max_length=20,
        choices=PaymentStatus.choices,
        default=PaymentStatus.UNPAID,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-bill_date", "-id"]

    def __str__(self):
        return self.bill_number
