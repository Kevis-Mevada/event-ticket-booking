from decimal import Decimal

import pytest
from rest_framework.test import APIClient

from events.models import Event


@pytest.mark.django_db
def test_user_can_book_upcoming_event_and_snapshot_total_price(auth_client, future_dt):
    """POST /api/events/:id/book creates confirmed booking, snapshots total_price, decrements seats."""
    event = Event.objects.create(
        event_code="BOOK-01",
        name="Indie Night",
        venue="Club",
        category="concert",
        date_time=future_dt,
        ticket_price=Decimal("25.50"),
        seats_available=10,
    )

    response = auth_client.post(
        f"/api/events/{event.id}/book",
        {"tickets": 3},
        format="json",
    )

    assert response.status_code == 201
    data = response.json()
    assert data["tickets"] == 3
    assert data["total_price"] == "76.50"
    assert data["status"] == "confirmed"
    assert data["event"]["id"] == event.id
    assert "created_at" in data

    event.refresh_from_db()
    assert event.seats_available == 7


@pytest.mark.django_db
@pytest.mark.parametrize("bad_tickets", [0, -2, 1.5, True, "2", None])
def test_book_rejects_invalid_ticket_counts_without_changing_seats(
    auth_client, future_dt, bad_tickets
):
    """Non-whole, zero, negative, or boolean ticket counts are rejected and seats stay unchanged."""
    event = Event.objects.create(
        event_code="BOOK-INV",
        name="Show",
        venue="Hall",
        category="theatre",
        date_time=future_dt,
        ticket_price="10.00",
        seats_available=5,
    )
    payload = {} if bad_tickets is None else {"tickets": bad_tickets}

    response = auth_client.post(f"/api/events/{event.id}/book", payload, format="json")

    assert response.status_code == 400
    assert "error" in response.json()
    event.refresh_from_db()
    assert event.seats_available == 5


@pytest.mark.django_db
def test_book_rejects_exceeding_available_seats_without_changing_seats(
    auth_client, future_dt
):
    """Booking more tickets than seats_available is rejected and seats do not change."""
    event = Event.objects.create(
        event_code="BOOK-FULL",
        name="Small Gig",
        venue="Room",
        category="concert",
        date_time=future_dt,
        ticket_price="15.00",
        seats_available=2,
    )

    response = auth_client.post(
        f"/api/events/{event.id}/book",
        {"tickets": 3},
        format="json",
    )

    assert response.status_code == 400
    assert "error" in response.json()
    event.refresh_from_db()
    assert event.seats_available == 2


@pytest.mark.django_db
def test_book_rejects_past_event_without_changing_seats(auth_client, past_dt):
    """Past events cannot be booked and seats_available remains unchanged."""
    event = Event.objects.create(
        event_code="BOOK-PAST",
        name="Past Gig",
        venue="Room",
        category="concert",
        date_time=past_dt,
        ticket_price="15.00",
        seats_available=10,
    )

    response = auth_client.post(
        f"/api/events/{event.id}/book",
        {"tickets": 2},
        format="json",
    )

    assert response.status_code == 400
    assert "error" in response.json()
    event.refresh_from_db()
    assert event.seats_available == 10


@pytest.mark.django_db
def test_book_missing_event_returns_404(auth_client):
    """Booking a nonexistent event returns 404."""
    response = auth_client.post("/api/events/999999/book", {"tickets": 1}, format="json")
    assert response.status_code == 404
    assert "error" in response.json()


@pytest.mark.django_db
def test_unauthenticated_cannot_book_event(future_dt):
    """Unauthenticated request to book returns 401."""
    event = Event.objects.create(
        event_code="BOOK-401",
        name="Show",
        venue="Hall",
        category="concert",
        date_time=future_dt,
        ticket_price="10.00",
        seats_available=5,
    )
    client = APIClient()
    response = client.post(f"/api/events/{event.id}/book", {"tickets": 1}, format="json")
    assert response.status_code == 401
    event.refresh_from_db()
    assert event.seats_available == 5
