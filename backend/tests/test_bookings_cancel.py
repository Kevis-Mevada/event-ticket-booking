from decimal import Decimal

import pytest
from rest_framework.test import APIClient

from bookings.models import Booking
from events.models import Event


@pytest.mark.django_db
def test_owner_can_cancel_confirmed_booking_and_restore_seats(
    auth_client, standard_user, future_dt
):
    """POST /api/bookings/:id/cancel marks booking cancelled and returns seats."""
    event = Event.objects.create(
        event_code="CAN-01",
        name="Concert",
        venue="Hall",
        category="concert",
        date_time=future_dt,
        ticket_price=Decimal("30.00"),
        seats_available=7,
    )
    booking = Booking.objects.create(
        user=standard_user,
        event=event,
        tickets=3,
        total_price=Decimal("90.00"),
        status=Booking.STATUS_CONFIRMED,
    )

    response = auth_client.post(f"/api/bookings/{booking.id}/cancel")

    assert response.status_code == 200
    assert response.json()["status"] == "cancelled"

    booking.refresh_from_db()
    event.refresh_from_db()
    assert booking.status == Booking.STATUS_CANCELLED
    assert event.seats_available == 10


@pytest.mark.django_db
def test_cannot_cancel_booking_twice_without_changing_seats(
    auth_client, standard_user, future_dt
):
    """Cancelling an already-cancelled booking returns 400 and does not double-credit seats."""
    event = Event.objects.create(
        event_code="CAN-TWICE",
        name="Concert",
        venue="Hall",
        category="concert",
        date_time=future_dt,
        ticket_price=Decimal("30.00"),
        seats_available=10,
    )
    booking = Booking.objects.create(
        user=standard_user,
        event=event,
        tickets=2,
        total_price=Decimal("60.00"),
        status=Booking.STATUS_CANCELLED,
    )

    response = auth_client.post(f"/api/bookings/{booking.id}/cancel")

    assert response.status_code == 400
    assert "error" in response.json()
    event.refresh_from_db()
    assert event.seats_available == 10


@pytest.mark.django_db
def test_other_user_cannot_cancel_someone_elses_booking(
    other_client, admin_client, standard_user, future_dt
):
    """Only the booking owner can cancel; another user or admin gets 403 and seats stay unchanged."""
    event = Event.objects.create(
        event_code="CAN-403",
        name="Concert",
        venue="Hall",
        category="concert",
        date_time=future_dt,
        ticket_price=Decimal("30.00"),
        seats_available=8,
    )
    booking = Booking.objects.create(
        user=standard_user,
        event=event,
        tickets=2,
        total_price=Decimal("60.00"),
        status=Booking.STATUS_CONFIRMED,
    )

    res_other = other_client.post(f"/api/bookings/{booking.id}/cancel")
    assert res_other.status_code == 403
    assert "error" in res_other.json()

    res_admin = admin_client.post(f"/api/bookings/{booking.id}/cancel")
    assert res_admin.status_code == 403

    booking.refresh_from_db()
    event.refresh_from_db()
    assert booking.status == Booking.STATUS_CONFIRMED
    assert event.seats_available == 8


@pytest.mark.django_db
def test_cannot_cancel_booking_after_event_started(
    auth_client, standard_user, past_dt
):
    """Cancelling after event start time returns 400 and leaves booking/seats unchanged."""
    event = Event.objects.create(
        event_code="CAN-PAST",
        name="Past Event",
        venue="Hall",
        category="theatre",
        date_time=past_dt,
        ticket_price=Decimal("20.00"),
        seats_available=5,
    )
    booking = Booking.objects.create(
        user=standard_user,
        event=event,
        tickets=2,
        total_price=Decimal("40.00"),
        status=Booking.STATUS_CONFIRMED,
    )

    response = auth_client.post(f"/api/bookings/{booking.id}/cancel")

    assert response.status_code == 400
    assert "error" in response.json()
    booking.refresh_from_db()
    event.refresh_from_db()
    assert booking.status == Booking.STATUS_CONFIRMED
    assert event.seats_available == 5


@pytest.mark.django_db
def test_cancel_missing_booking_returns_404(auth_client):
    """Cancelling a nonexistent booking returns 404."""
    response = auth_client.post("/api/bookings/999999/cancel")
    assert response.status_code == 404
    assert "error" in response.json()


@pytest.mark.django_db
def test_unauthenticated_cannot_cancel_booking(standard_user, future_dt):
    """Unauthenticated request to cancel returns 401."""
    event = Event.objects.create(
        event_code="CAN-401",
        name="Concert",
        venue="Hall",
        category="concert",
        date_time=future_dt,
        ticket_price=Decimal("20.00"),
        seats_available=5,
    )
    booking = Booking.objects.create(
        user=standard_user,
        event=event,
        tickets=1,
        total_price=Decimal("20.00"),
        status=Booking.STATUS_CONFIRMED,
    )
    client = APIClient()
    response = client.post(f"/api/bookings/{booking.id}/cancel")
    assert response.status_code == 401
