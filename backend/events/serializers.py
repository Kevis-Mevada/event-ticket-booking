from decimal import Decimal

from rest_framework import serializers

from events.models import Event


class EventSerializer(serializers.ModelSerializer):
    """Serializer for Event representation and input validation."""

    ticket_price = serializers.DecimalField(
        max_digits=10,
        decimal_places=2,
        min_value=Decimal("0.00"),
    )
    seats_available = serializers.IntegerField(min_value=0)

    class Meta:
        model = Event
        fields = (
            "id",
            "event_code",
            "name",
            "venue",
            "category",
            "date_time",
            "ticket_price",
            "seats_available",
        )
        extra_kwargs = {
            "event_code": {"validators": []},
        }
