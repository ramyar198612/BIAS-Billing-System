
from django.db import models


class CompanySettings(models.Model):
    business_name = models.CharField(max_length=200, default="BIAS")
    logo = models.URLField(blank=True)
    address = models.TextField(blank=True)
    state = models.CharField(max_length=100, default="Tamil Nadu")
    website = models.URLField(blank=True)
    email = models.EmailField(blank=True)
    mobile = models.CharField(max_length=20, blank=True)
    gstin = models.CharField(max_length=20, blank=True)
    cin = models.CharField(max_length=30, blank=True)

    bank_name = models.CharField(max_length=150, blank=True)
    account_name = models.CharField(max_length=150, blank=True)
    account_number = models.CharField(max_length=50, blank=True)
    ifsc_code = models.CharField(max_length=20, blank=True)
    branch = models.CharField(max_length=150, blank=True)

    upi_id = models.CharField(max_length=100, blank=True)
    payment_info = models.TextField(blank=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Company Settings"
        verbose_name_plural = "Company Settings"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def __str__(self):
        return self.business_name
