from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from bookings.serializers import BookingSerializer
from bookings.services import book_tickets, cancel_booking, list_user_bookings


class BookEventView(APIView):
    """Book tickets for an upcoming event."""

    permission_classes = [IsAuthenticated]

    def post(self, request, event_id: int):
        booking = book_tickets(request.user, event_id, request.data.get("tickets"))
        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class MyBookingsView(APIView):
    """List all bookings made by the authenticated user."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        bookings = list_user_bookings(request.user)
        return Response(
            BookingSerializer(bookings, many=True).data,
            status=status.HTTP_200_OK,
        )


class CancelBookingView(APIView):
    """Cancel an authenticated user's booking."""

    permission_classes = [IsAuthenticated]

    def post(self, request, booking_id: int):
        booking = cancel_booking(request.user, booking_id)
        return Response(BookingSerializer(booking).data, status=status.HTTP_200_OK)
