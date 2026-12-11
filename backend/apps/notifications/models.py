
from django.db import models


class EmailLog(models.Model):

    class Event(models.TextChoices):
        INVOICE_CREATED = "INVOICE_CREATED", "Invoice Created"
        BILL_CREATED = "BILL_CREATED", "Bill Created"
        INVOICE_SENT = "INVOICE_SENT", "Invoice Sent"
        QUOTATION_CREATED = "QUOTATION_CREATED", "Quotation Created"
        QUOTATION_SENT = "QUOTATION_SENT", "Quotation Sent"
        PAYMENT_UPDATED = "PAYMENT_UPDATED", "Payment Updated"
        CUSTOM = "CUSTOM", "Custom Email"

    class Status(models.TextChoices):
        SENT = "SENT", "Sent"
        FAILED = "FAILED", "Failed"

    event = models.CharField(max_length=30, choices=Event.choices)
    recipient = models.EmailField()
    subject = models.CharField(max_length=255)
    body = models.TextField(blank=True)
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.FAILED,
    )
    error = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.event} - {self.recipient} - {self.status}"
