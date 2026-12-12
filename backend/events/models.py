from decimal import Decimal

from django.core.validators import MinValueValidator
from django.db import models


class Event(models.Model):
    """Represents a bookable event with seat capacity and pricing."""

    event_code = models.CharField(max_length=50, unique=True)
    name = models.CharField(max_length=255)
    venue = models.CharField(max_length=255)
    category = models.CharField(max_length=100)
    date_time = models.DateTimeField()
    ticket_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    seats_available = models.PositiveIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["date_time", "id"]

    def __str__(self) -> str:
        return f"{self.event_code}: {self.name}"
