from decimal import Decimal

import pytest
from rest_framework.test import APIClient

from bookings.models import Booking
from events.models import Event


@pytest.mark.django_db
@pytest.mark.parametrize(
    "method,path_template",
    [
        ("post", "/api/events"),
        ("get", "/api/events"),
        ("get", "/api/events/search"),
        ("put", "/api/events/{event_id}"),
        ("delete", "/api/events/{event_id}"),
        ("post", "/api/events/{event_id}/book"),
        ("post", "/api/events/{event_id}/add-seats"),
        ("get", "/api/bookings/me"),
        ("post", "/api/bookings/{booking_id}/cancel"),
    ],
)
def test_every_protected_endpoint_rejects_unauthenticated_and_invalid_token_with_401(
    standard_user, future_dt, method, path_template
):
    """All protected endpoints return 401 without credentials or with an invalid JWT."""
    event = Event.objects.create(
        event_code="PERM-01",
        name="Permission Check",
        venue="Hall",
        category="conference",
        date_time=future_dt,
        ticket_price=Decimal("25.00"),
        seats_available=10,
    )
    booking = Booking.objects.create(
        user=standard_user,
        event=event,
        tickets=1,
        total_price=Decimal("25.00"),
        status=Booking.STATUS_CONFIRMED,
    )
    path = path_template.format(event_id=event.id, booking_id=booking.id)

    anon_client = APIClient()
    anon_res = getattr(anon_client, method)(path, {}, format="json")
    assert anon_res.status_code == 401
    assert "error" in anon_res.json()

    bad_token_client = APIClient()
    bad_token_client.credentials(HTTP_AUTHORIZATION="Bearer invalid.jwt.token")
    bad_res = getattr(bad_token_client, method)(path, {}, format="json")
    assert bad_res.status_code == 401
    assert "error" in bad_res.json()


@pytest.mark.django_db
@pytest.mark.parametrize(
    "method,path_template",
    [
        ("post", "/api/events"),
        ("put", "/api/events/{event_id}"),
        ("delete", "/api/events/{event_id}"),
        ("post", "/api/events/{event_id}/add-seats"),
        ("post", "/api/bookings/{booking_id}/cancel"),
    ],
)
def test_restricted_endpoints_return_403_for_unauthorized_authenticated_users(
    other_client, standard_user, future_dt, method, path_template
):
    """Non-admin users get 403 on admin routes, and non-owners get 403 on cancel."""
    event = Event.objects.create(
        event_code="PERM-403",
        name="Restricted Event",
        venue="Hall",
        category="concert",
        date_time=future_dt,
        ticket_price=Decimal("20.00"),
        seats_available=10,
    )
    booking = Booking.objects.create(
        user=standard_user,
        event=event,
        tickets=1,
        total_price=Decimal("20.00"),
        status=Booking.STATUS_CONFIRMED,
    )
    path = path_template.format(event_id=event.id, booking_id=booking.id)

    response = getattr(other_client, method)(path, {}, format="json")
    assert response.status_code == 403
    assert "error" in response.json()
