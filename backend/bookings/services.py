from django.db import transaction
from django.utils import timezone
from rest_framework import status

from bookings.models import Booking
from config.exceptions import ServiceError
from config.validators import validate_positive_whole_number
from events.models import Event


def list_user_bookings(user):
    """Return all bookings belonging to the given user, newest first."""
    return (
        Booking.objects.filter(user=user)
        .select_related("event")
        .order_by("-created_at", "-id")
    )


def book_tickets(user, event_id: int, raw_tickets) -> Booking:
    """Atomically book tickets for an upcoming event using row-level locking."""
    tickets = validate_positive_whole_number(raw_tickets, "tickets")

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


def cancel_booking(user, booking_id: int) -> Booking:
    """Atomically cancel a user's upcoming booking and restore seats."""
    with transaction.atomic():
        try:
            booking = Booking.objects.select_for_update().get(pk=booking_id)
        except Booking.DoesNotExist as exc:
            raise ServiceError(
                "Booking not found.", status_code=status.HTTP_404_NOT_FOUND
            ) from exc

        if booking.user_id != user.id:
            raise ServiceError(
                "You can only cancel your own bookings.",
                status_code=status.HTTP_403_FORBIDDEN,
            )

        event = Event.objects.select_for_update().get(pk=booking.event_id)

        if booking.status == Booking.STATUS_CANCELLED:
            raise ServiceError("Booking is already cancelled.")

        if event.date_time <= timezone.now():
            raise ServiceError("Cannot cancel a booking after the event has started.")

        booking.status = Booking.STATUS_CANCELLED
        booking.save(update_fields=["status"])

        event.seats_available += booking.tickets
        event.save(update_fields=["seats_available", "updated_at"])

        booking.event = event
        return booking
