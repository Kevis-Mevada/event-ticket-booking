from decimal import Decimal

import pytest
from rest_framework.test import APIClient

from bookings.models import Booking
from events.models import Event


@pytest.mark.django_db
def test_my_bookings_returns_only_logged_in_users_bookings_with_price_snapshot(
    auth_client, other_client, standard_user, other_user, future_dt
):
    """GET /api/bookings/me returns only the caller's bookings with original total_price."""
    event = Event.objects.create(
        event_code="ME-01",
        name="Keynote",
        venue="Main Hall",
        category="conference",
        date_time=future_dt,
        ticket_price=Decimal("40.00"),
        seats_available=20,
    )
    my_booking = Booking.objects.create(
        user=standard_user,
        event=event,
        tickets=2,
        total_price=Decimal("80.00"),
        status=Booking.STATUS_CONFIRMED,
    )
    Booking.objects.create(
        user=other_user,
        event=event,
        tickets=1,
        total_price=Decimal("40.00"),
        status=Booking.STATUS_CONFIRMED,
    )

    # Changing event price later must not alter stored booking total_price
    event.ticket_price = Decimal("99.00")
    event.save()

    response = auth_client.get("/api/bookings/me")

    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["id"] == my_booking.id
    assert data[0]["tickets"] == 2
    assert data[0]["total_price"] == "80.00"
    assert data[0]["status"] == "confirmed"
    assert data[0]["event"]["event_code"] == "ME-01"

    other_res = other_client.get("/api/bookings/me")
    assert other_res.status_code == 200
    assert len(other_res.json()) == 1
    assert other_res.json()[0]["tickets"] == 1


@pytest.mark.django_db
def test_unauthenticated_cannot_view_my_bookings():
    """Unauthenticated request to GET /api/bookings/me returns 401."""
    client = APIClient()
    response = client.get("/api/bookings/me")
    assert response.status_code == 401
    assert "error" in response.json()
