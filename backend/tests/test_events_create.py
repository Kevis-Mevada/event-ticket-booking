import pytest
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_admin_can_create_event(admin_client, future_dt):
    """Admin can create an event and receives all required event fields."""
    payload = {
        "event_code": "CONF-2026",
        "name": "PyCon India",
        "venue": "Bengaluru Convention Center",
        "category": "conference",
        "date_time": future_dt.isoformat(),
        "ticket_price": "49.99",
        "seats_available": 100,
    }
    response = admin_client.post("/api/events", payload, format="json")

    assert response.status_code == 201
    data = response.json()
    assert data["id"] is not None
    assert data["event_code"] == "CONF-2026"
    assert data["name"] == "PyCon India"
    assert data["venue"] == "Bengaluru Convention Center"
    assert data["category"] == "conference"
    assert data["ticket_price"] == "49.99"
    assert data["seats_available"] == 100


@pytest.mark.django_db
def test_create_event_rejects_duplicate_event_code(admin_client, future_dt):
    """Creating two events with the same event_code is rejected with a clear error."""
    payload = {
        "event_code": "ROCK-01",
        "name": "Rock Night",
        "venue": "Arena",
        "category": "concert",
        "date_time": future_dt.isoformat(),
        "ticket_price": "25.00",
        "seats_available": 50,
    }
    first = admin_client.post("/api/events", payload, format="json")
    assert first.status_code == 201

    second = admin_client.post(
        "/api/events",
        {**payload, "name": "Another Night"},
        format="json",
    )
    assert second.status_code == 400
    assert "error" in second.json()


@pytest.mark.django_db
def test_create_event_rejects_negative_price_or_seats(admin_client, future_dt):
    """Creating an event with negative ticket_price or seats_available is rejected."""
    base = {
        "event_code": "BAD-01",
        "name": "Bad Event",
        "venue": "Hall",
        "category": "theatre",
        "date_time": future_dt.isoformat(),
    }
    bad_price = admin_client.post(
        "/api/events",
        {**base, "ticket_price": "-10.00", "seats_available": 10},
        format="json",
    )
    assert bad_price.status_code == 400
    assert "error" in bad_price.json()

    bad_seats = admin_client.post(
        "/api/events",
        {**base, "event_code": "BAD-02", "ticket_price": "10.00", "seats_available": -1},
        format="json",
    )
    assert bad_seats.status_code == 400
    assert "error" in bad_seats.json()


@pytest.mark.django_db
def test_non_admin_cannot_create_event(auth_client, future_dt):
    """Standard user receives 403 when attempting to create an event."""
    payload = {
        "event_code": "USER-01",
        "name": "Unauthorized Event",
        "venue": "Hall",
        "category": "sports",
        "date_time": future_dt.isoformat(),
        "ticket_price": "15.00",
        "seats_available": 20,
    }
    response = auth_client.post("/api/events", payload, format="json")
    assert response.status_code == 403
    assert "error" in response.json()


@pytest.mark.django_db
def test_unauthenticated_cannot_create_event(future_dt):
    """Unauthenticated request to create an event receives 401."""
    client = APIClient()
    response = client.post("/api/events", {}, format="json")
    assert response.status_code == 401
    assert "error" in response.json()
