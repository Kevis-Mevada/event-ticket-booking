from django.db import transaction
from django.utils import timezone
from rest_framework import status

from bookings.models import Booking
from config.exceptions import ServiceError
from events.models import Event


def _validate_positive_whole_number(value, field_name: str) -> int:
    """Ensure value is a strict integer (not bool/float/string) of at least 1."""
    if isinstance(value, bool) or not isinstance(value, int) or value < 1:
        raise ServiceError(f"{field_name} must be a whole number of at least 1.")
    return value


def book_tickets(user, event_id: int, raw_tickets) -> Booking:
    """Atomically book tickets for an upcoming event using row-level locking."""
    tickets = _validate_positive_whole_number(raw_tickets, "tickets")

    with transaction.atomic():
        try:
            event = Event.objects.select_for_update().get(pk=event_id)
        except Event.DoesNotExist as exc:
            raise ServiceError(
                "Event not found.", status_code=status.HTTP_404_NOT_FOUND
            ) from exc

        if event.date_time <= timezone.now():
            raise ServiceError("Past events cannot be booked.")

        if tickets > event.seats_available:
            raise ServiceError(
                f"Not enough seats available. Only {event.seats_available} remaining."
            )

        event.seats_available -= tickets
        event.save(update_fields=["seats_available", "updated_at"])

        return Booking.objects.create(
            user=user,
            event=event,
            tickets=tickets,
            total_price=event.ticket_price * tickets,
            status=Booking.STATUS_CONFIRMED,
        )
