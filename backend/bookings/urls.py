from django.urls import path

from bookings.views import BookEventView, CancelBookingView, MyBookingsView

urlpatterns = [
    path("events/<int:event_id>/book", BookEventView.as_view(), name="event-book"),
    path("bookings/me", MyBookingsView.as_view(), name="bookings-me"),
    path(
        "bookings/<int:booking_id>/cancel",
        CancelBookingView.as_view(),
        name="booking-cancel",
    ),
]
