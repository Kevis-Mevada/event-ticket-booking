from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from bookings.serializers import BookingSerializer
from bookings.services import book_tickets


class BookEventView(APIView):
    """Book tickets for an upcoming event."""

    permission_classes = [IsAuthenticated]

    def post(self, request, event_id: int):
        booking = book_tickets(request.user, event_id, request.data.get("tickets"))
        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)
