from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from events.models import Event


@pytest.mark.django_db
def test_search_events_by_name_venue_category_date_and_price(auth_client):
    """GET /api/events/search filters upcoming events across all supported criteria."""
    now = timezone.now()
    Event.objects.create(
        event_code="PAST-SEARCH",
        name="Jazz Night",
        venue="Blue Note",
        category="concert",
        date_time=now - timedelta(days=1),
        ticket_price="30.00",
        seats_available=20,
    )
    match = Event.objects.create(
        event_code="JAZZ-01",
        name="Summer Jazz Festival",
        venue="City Amphitheatre",
        category="concert",
        date_time=now + timedelta(days=5),
        ticket_price="45.00",
        seats_available=100,
    )
    Event.objects.create(
        event_code="TECH-01",
        name="Tech Summit",
        venue="Convention Hall",
        category="conference",
        date_time=now + timedelta(days=15),
        ticket_price="120.00",
        seats_available=50,
    )

    res_name = auth_client.get("/api/events/search", {"name": "jazz"})
    assert res_name.status_code == 200
    assert [e["event_code"] for e in res_name.json()] == [match.event_code]

    res_venue = auth_client.get("/api/events/search", {"venue": "amphitheatre"})
    assert res_venue.status_code == 200
    assert [e["event_code"] for e in res_venue.json()] == [match.event_code]

    res_cat = auth_client.get("/api/events/search", {"category": "CONFERENCE"})
    assert res_cat.status_code == 200
    assert [e["event_code"] for e in res_cat.json()] == ["TECH-01"]

    date_from = (now + timedelta(days=3)).date().isoformat()
    date_to = (now + timedelta(days=7)).date().isoformat()
    res_date = auth_client.get(
        "/api/events/search", {"date_from": date_from, "date_to": date_to}
    )
    assert res_date.status_code == 200
    assert [e["event_code"] for e in res_date.json()] == [match.event_code]

    res_price = auth_client.get(
        "/api/events/search", {"min_price": "40", "max_price": "60"}
    )
    assert res_price.status_code == 200
    assert [e["event_code"] for e in res_price.json()] == [match.event_code]


@pytest.mark.django_db
def test_search_events_rejects_invalid_filter_params(auth_client):
    """Invalid price or date filter returns 400 with consistent error JSON."""
    bad_price = auth_client.get("/api/events/search", {"min_price": "abc"})
    assert bad_price.status_code == 400
    assert "error" in bad_price.json()

    bad_date = auth_client.get("/api/events/search", {"date_from": "not-a-date"})
    assert bad_date.status_code == 400
    assert "error" in bad_date.json()


@pytest.mark.django_db
def test_unauthenticated_cannot_search_events():
    """Unauthenticated request to GET /api/events/search returns 401."""
    client = APIClient()
    response = client.get("/api/events/search")
    assert response.status_code == 401
    assert "error" in response.json()
