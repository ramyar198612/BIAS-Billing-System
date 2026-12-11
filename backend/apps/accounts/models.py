
from django.db import models
from django.contrib.auth.models import AbstractUser


class User(AbstractUser):

    class Role(models.TextChoices):
        ADMIN = "ADMIN", "Admin"
        STAFF = "STAFF", "Staff"

    role = models.CharField(
        max_length=10,
        choices=Role.choices,
        default=Role.STAFF,
    )

    def save(self, *args, **kwargs):
        if self.is_superuser:
            self.role = self.Role.ADMIN

        self.is_staff = (
            self.is_superuser or self.role == self.Role.ADMIN
        )

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.username} ({self.role})"
