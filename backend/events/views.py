from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from events.serializers import EventSerializer
from events.services import (
    add_seats,
    create_event,
    delete_event,
    list_upcoming_events,
    search_events,
    update_event,
)
from users.permissions import IsAdminRole


class EventListCreateView(APIView):
    """List upcoming events (authenticated) or create an event (admin only)."""

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdminRole()]
        return [IsAuthenticated()]

    def get(self, request):
        events = list_upcoming_events()
        return Response(EventSerializer(events, many=True).data, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = EventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = create_event(serializer.validated_data)
        return Response(EventSerializer(event).data, status=status.HTTP_201_CREATED)


class EventSearchView(APIView):
    """Search upcoming events by name, venue, category, date range, or price range."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        events = search_events(request.query_params)
        return Response(EventSerializer(events, many=True).data, status=status.HTTP_200_OK)


class EventDetailView(APIView):
    """Update or delete a specific event (admin only)."""

    permission_classes = [IsAdminRole]

    def put(self, request, event_id: int):
        serializer = EventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = update_event(event_id, serializer.validated_data)
        return Response(EventSerializer(event).data, status=status.HTTP_200_OK)

    def delete(self, request, event_id: int):
        delete_event(event_id)
        return Response(status=status.HTTP_204_NO_CONTENT)


class EventAddSeatsView(APIView):
    """Add seats to an event (admin only)."""

    permission_classes = [IsAdminRole]

    def post(self, request, event_id: int):
        event = add_seats(event_id, request.data.get("seats"))
        return Response(EventSerializer(event).data, status=status.HTTP_200_OK)
