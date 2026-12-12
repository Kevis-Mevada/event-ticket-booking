from django.urls import path

from events.views import (
    EventAddSeatsView,
    EventDetailView,
    EventListCreateView,
    EventSearchView,
)

urlpatterns = [
    path("events", EventListCreateView.as_view(), name="events-list-create"),
    path("events/search", EventSearchView.as_view(), name="events-search"),
    path("events/<int:event_id>", EventDetailView.as_view(), name="events-detail"),
    path(
        "events/<int:event_id>/add-seats",
        EventAddSeatsView.as_view(),
        name="events-add-seats",
    ),
]
