from django.utils import timezone

from config.exceptions import ServiceError
from events.models import Event


def list_upcoming_events():
    """Return all events scheduled in the future, ordered soonest first."""
    return Event.objects.filter(date_time__gt=timezone.now()).order_by("date_time", "id")


def create_event(data: dict) -> Event:
    """Create a new event after verifying event_code uniqueness."""
    event_code = data["event_code"].strip()
    if Event.objects.filter(event_code=event_code).exists():
        raise ServiceError("An event with this event code already exists.")

    return Event.objects.create(
        event_code=event_code,
        name=data["name"].strip(),
        venue=data["venue"].strip(),
        category=data["category"].strip(),
        date_time=data["date_time"],
        ticket_price=data["ticket_price"],
        seats_available=data["seats_available"],
    )
