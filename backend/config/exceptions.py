from rest_framework import status
from rest_framework.exceptions import APIException
from rest_framework.response import Response
from rest_framework.views import exception_handler


class ServiceError(Exception):
    """Domain-level error raised by service functions with an HTTP status code."""

    def __init__(self, message: str, status_code: int = status.HTTP_400_BAD_REQUEST):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _extract_error_message(data) -> str:
    """Extract a readable summary message from DRF error payloads."""
    if isinstance(data, dict):
        if "detail" in data:
            return str(data["detail"])
        for field, value in data.items():
            if isinstance(value, list) and value:
                return f"{field}: {value[0]}"
            return f"{field}: {value}"
    if isinstance(data, list) and data:
        return str(data[0])
    return str(data)


def custom_exception_handler(exc, context):
    """Return consistent JSON error payloads across DRF and service-layer exceptions."""
    if isinstance(exc, ServiceError):
        return Response({"error": exc.message}, status=exc.status_code)

    response = exception_handler(exc, context)
    if response is None:
        return None

    message = _extract_error_message(response.data)
    payload = {"error": message}
    if isinstance(response.data, dict) and "detail" not in response.data:
        payload["details"] = response.data
    elif isinstance(exc, APIException) and isinstance(response.data, list):
        payload["details"] = response.data
    response.data = payload
    return response
