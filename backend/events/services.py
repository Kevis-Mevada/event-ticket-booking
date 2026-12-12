from datetime import datetime, time
from decimal import Decimal, InvalidOperation

from django.utils import timezone
from django.utils.dateparse import parse_date, parse_datetime

from config.exceptions import ServiceError
from events.models import Event


def _parse_decimal(raw: str | None, field_name: str) -> Decimal | None:
    """Parse an optional non-negative Decimal filter value."""
    if raw is None or raw == "":
        return None
    try:
        value = Decimal(raw)
    except InvalidOperation as exc:
        raise ServiceError(f"Invalid {field_name} value.") from exc
    if value < 0:
        raise ServiceError(f"{field_name} cannot be negative.")
    return value


def _parse_datetime_bound(raw: str | None, field_name: str, is_end: bool) -> datetime | None:
    """Parse an ISO date or datetime query parameter into a timezone-aware datetime."""
    if raw is None or raw == "":
        return None
    dt = parse_datetime(raw)
    if dt is None:
        parsed_date = parse_date(raw)
        if parsed_date is None:
            raise ServiceError(f"Invalid {field_name} format. Use ISO date or datetime.")
        bound_time = time.max if is_end else time.min
        dt = datetime.combine(parsed_date, bound_time)
    if timezone.is_naive(dt):
        dt = timezone.make_aware(dt, timezone.get_current_timezone())
    return dt


def list_upcoming_events():
    """Return all events scheduled in the future, ordered soonest first."""
    return Event.objects.filter(date_time__gt=timezone.now()).order_by("date_time", "id")


def search_events(params: dict):
    """Filter upcoming events by name, venue, category, date range, and price range."""
    qs = list_upcoming_events()

    if name := (params.get("name") or "").strip():
        qs = qs.filter(name__icontains=name)
    if venue := (params.get("venue") or "").strip():
        qs = qs.filter(venue__icontains=venue)
    if category := (params.get("category") or "").strip():
        qs = qs.filter(category__iexact=category)

    date_from = _parse_datetime_bound(params.get("date_from"), "date_from", is_end=False)
    date_to = _parse_datetime_bound(params.get("date_to"), "date_to", is_end=True)
    if date_from is not None:
        qs = qs.filter(date_time__gte=date_from)
    if date_to is not None:
        qs = qs.filter(date_time__lte=date_to)

    min_price = _parse_decimal(params.get("min_price"), "min_price")
    max_price = _parse_decimal(params.get("max_price"), "max_price")
    if min_price is not None:
        qs = qs.filter(ticket_price__gte=min_price)
    if max_price is not None:
        qs = qs.filter(ticket_price__lte=max_price)

    return qs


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
