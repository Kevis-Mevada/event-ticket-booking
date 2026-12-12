from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from events.models import Event


@pytest.mark.django_db
def test_authenticated_user_lists_only_upcoming_events(auth_client):
    """GET /api/events returns only future events ordered by date_time ascending."""
    now = timezone.now()
    Event.objects.create(
        event_code="PAST-01",
        name="Past Show",
        venue="Old Hall",
        category="concert",
        date_time=now - timedelta(days=1),
        ticket_price="20.00",
        seats_available=10,
    )
    later = Event.objects.create(
        event_code="FUT-02",
        name="Later Show",
        venue="Hall B",
        category="theatre",
        date_time=now + timedelta(days=10),
        ticket_price="40.00",
        seats_available=25,
    )
    sooner = Event.objects.create(
        event_code="FUT-01",
        name="Sooner Show",
        venue="Hall A",
        category="conference",
        date_time=now + timedelta(days=2),
        ticket_price="30.00",
        seats_available=50,
    )

    response = auth_client.get("/api/events")

    assert response.status_code == 200
    codes = [item["event_code"] for item in response.json()]
    assert codes == [sooner.event_code, later.event_code]


@pytest.mark.django_db
def test_unauthenticated_cannot_list_events():
    """Unauthenticated request to GET /api/events returns 401."""
    client = APIClient()
    response = client.get("/api/events")
    assert response.status_code == 401
    assert "error" in response.json()
