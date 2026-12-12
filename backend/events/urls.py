from django.urls import path

from events.views import EventDetailView, EventListCreateView, EventSearchView

urlpatterns = [
    path("events", EventListCreateView.as_view(), name="events-list-create"),
    path("events/search", EventSearchView.as_view(), name="events-search"),
    path("events/<int:event_id>", EventDetailView.as_view(), name="events-detail"),
]
