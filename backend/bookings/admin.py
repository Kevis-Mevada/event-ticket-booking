from django.contrib import admin

from bookings.models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    """Admin configuration for Booking model."""

    list_display = ("id", "user", "event", "tickets", "total_price", "status", "created_at")
    list_filter = ("status",)
