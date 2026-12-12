from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from events.serializers import EventSerializer
from events.services import create_event
from users.permissions import IsAdminRole


class EventListCreateView(APIView):
    """Create events (admin only)."""

    def get_permissions(self):
        return [IsAdminRole()]

    def post(self, request):
        serializer = EventSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event = create_event(serializer.validated_data)
        return Response(EventSerializer(event).data, status=status.HTTP_201_CREATED)
