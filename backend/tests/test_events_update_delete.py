import pytest
from rest_framework.test import APIClient

from events.models import Event


@pytest.mark.django_db
def test_admin_can_update_event_and_keep_own_code(admin_client, future_dt):
    """PUT /api/events/:id updates fields and allows keeping the same event_code."""
    event = Event.objects.create(
        event_code="EVT-100",
        name="Original Name",
        venue="Old Venue",
        category="concert",
        date_time=future_dt,
        ticket_price="25.00",
        seats_available=40,
    )
    payload = {
        "event_code": "EVT-100",
        "name": "Updated Name",
        "venue": "New Venue",
        "category": "theatre",
        "date_time": future_dt.isoformat(),
        "ticket_price": "35.50",
        "seats_available": 60,
    }
    response = admin_client.put(f"/api/events/{event.id}", payload, format="json")

    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Updated Name"
    assert data["venue"] == "New Venue"
    assert data["ticket_price"] == "35.50"
    assert data["seats_available"] == 60


@pytest.mark.django_db
def test_update_event_rejects_duplicate_event_code(admin_client, future_dt):
    """PUT /api/events/:id rejects changing event_code to another event's code."""
    Event.objects.create(
        event_code="CODE-A",
        name="Event A",
        venue="Venue A",
        category="concert",
        date_time=future_dt,
        ticket_price="20.00",
        seats_available=10,
    )
    event_b = Event.objects.create(
        event_code="CODE-B",
        name="Event B",
        venue="Venue B",
        category="sports",
        date_time=future_dt,
        ticket_price="30.00",
        seats_available=15,
    )
    payload = {
        "event_code": "CODE-A",
        "name": "Event B Updated",
        "venue": "Venue B",
        "category": "sports",
        "date_time": future_dt.isoformat(),
        "ticket_price": "30.00",
        "seats_available": 15,
    }
    response = admin_client.put(f"/api/events/{event_b.id}", payload, format="json")

    assert response.status_code == 400
    assert "error" in response.json()
    event_b.refresh_from_db()
    assert event_b.event_code == "CODE-B"


@pytest.mark.django_db
def test_admin_can_delete_event(admin_client, future_dt):
    """DELETE /api/events/:id removes the event and returns 204."""
    event = Event.objects.create(
        event_code="DEL-01",
        name="Delete Me",
        venue="Venue",
        category="conference",
        date_time=future_dt,
        ticket_price="10.00",
        seats_available=5,
    )
    response = admin_client.delete(f"/api/events/{event.id}")

    assert response.status_code == 204
    assert not Event.objects.filter(id=event.id).exists()


@pytest.mark.django_db
def test_update_or_delete_missing_event_returns_404(admin_client, future_dt):
    """PUT and DELETE on nonexistent event return 404 with JSON error."""
    payload = {
        "event_code": "MISS-01",
        "name": "Missing",
        "venue": "Venue",
        "category": "concert",
        "date_time": future_dt.isoformat(),
        "ticket_price": "10.00",
        "seats_available": 5,
    }
    put_res = admin_client.put("/api/events/999999", payload, format="json")
    assert put_res.status_code == 404
    assert "error" in put_res.json()

    del_res = admin_client.delete("/api/events/999999")
    assert del_res.status_code == 404
    assert "error" in del_res.json()


@pytest.mark.django_db
def test_non_admin_cannot_update_or_delete_event(auth_client, future_dt):
    """Standard user receives 403 for PUT and DELETE on /api/events/:id."""
    event = Event.objects.create(
        event_code="PROT-01",
        name="Protected",
        venue="Venue",
        category="concert",
        date_time=future_dt,
        ticket_price="10.00",
        seats_available=5,
    )
    put_res = auth_client.put(f"/api/events/{event.id}", {}, format="json")
    assert put_res.status_code == 403

    del_res = auth_client.delete(f"/api/events/{event.id}")
    assert del_res.status_code == 403
    assert Event.objects.filter(id=event.id).exists()
