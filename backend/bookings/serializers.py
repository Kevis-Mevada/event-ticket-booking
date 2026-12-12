from rest_framework import serializers

from bookings.models import Booking
from events.serializers import EventSerializer


class BookingSerializer(serializers.ModelSerializer):
    """Serializer for booking details including nested event summary."""

    event = EventSerializer(read_only=True)

    class Meta:
        model = Booking
        fields = ("id", "event", "tickets", "total_price", "created_at", "status")
