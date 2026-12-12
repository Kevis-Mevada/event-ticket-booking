import pytest
from rest_framework.test import APIClient

from events.models import Event


@pytest.mark.django_db
def test_admin_can_add_seats_to_event(admin_client, future_dt):
    """POST /api/events/:id/add-seats increases seats_available by requested amount."""
    event = Event.objects.create(
        event_code="SEATS-01",
        name="Stadium Show",
        venue="Arena",
        category="sports",
        date_time=future_dt,
        ticket_price="50.00",
        seats_available=20,
    )

    response = admin_client.post(
        f"/api/events/{event.id}/add-seats",
        {"seats": 50},
        format="json",
    )

    assert response.status_code == 200
    assert response.json()["seats_available"] == 70
    event.refresh_from_db()
    assert event.seats_available == 70


@pytest.mark.django_db
@pytest.mark.parametrize("bad_seats", [0, -10, 2.5, True, "10", None])
def test_add_seats_rejects_invalid_values_without_changing_seats(
    admin_client, future_dt, bad_seats
):
    """Invalid seat counts are rejected with 400 and seats_available stays unchanged."""
    event = Event.objects.create(
        event_code="SEATS-INV",
        name="Show",
        venue="Hall",
        category="concert",
        date_time=future_dt,
        ticket_price="30.00",
        seats_available=15,
    )
    payload = {} if bad_seats is None else {"seats": bad_seats}

    response = admin_client.post(
        f"/api/events/{event.id}/add-seats",
        payload,
        format="json",
    )

    assert response.status_code == 400
    assert "error" in response.json()
    event.refresh_from_db()
    assert event.seats_available == 15


@pytest.mark.django_db
def test_add_seats_missing_event_returns_404(admin_client):
    """Adding seats to a nonexistent event returns 404."""
    response = admin_client.post(
        "/api/events/999999/add-seats",
        {"seats": 10},
        format="json",
    )
    assert response.status_code == 404
    assert "error" in response.json()


@pytest.mark.django_db
def test_non_admin_cannot_add_seats(auth_client, future_dt):
    """Standard user receives 403 and seats_available stays unchanged."""
    event = Event.objects.create(
        event_code="SEATS-403",
        name="Show",
        venue="Hall",
        category="concert",
        date_time=future_dt,
        ticket_price="30.00",
        seats_available=15,
    )
    response = auth_client.post(
        f"/api/events/{event.id}/add-seats",
        {"seats": 10},
        format="json",
    )
    assert response.status_code == 403
    event.refresh_from_db()
    assert event.seats_available == 15


@pytest.mark.django_db
def test_unauthenticated_cannot_add_seats(future_dt):
    """Unauthenticated request receives 401."""
    event = Event.objects.create(
        event_code="SEATS-401",
        name="Show",
        venue="Hall",
        category="concert",
        date_time=future_dt,
        ticket_price="30.00",
        seats_available=15,
    )
    client = APIClient()
    response = client.post(
        f"/api/events/{event.id}/add-seats",
        {"seats": 10},
        format="json",
    )
    assert response.status_code == 401
