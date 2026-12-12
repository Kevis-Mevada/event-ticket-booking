from django.contrib import admin

from events.models import Event


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    """Admin configuration for Event model."""

    list_display = (
        "event_code",
        "name",
        "venue",
        "category",
        "date_time",
        "ticket_price",
        "seats_available",
    )
    search_fields = ("event_code", "name", "venue", "category")
