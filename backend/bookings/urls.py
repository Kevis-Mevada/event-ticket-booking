from django.urls import path

from bookings.views import BookEventView

urlpatterns = [
    path("events/<int:event_id>/book", BookEventView.as_view(), name="event-book"),
]
