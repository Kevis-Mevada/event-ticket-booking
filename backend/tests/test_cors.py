import pytest
from rest_framework.test import APIClient


def test_cors_allows_configured_vite_origin():
    """Preflight and API responses include Access-Control-Allow-Origin for Vite dev origin."""
    client = APIClient()
    preflight = client.options(
        "/api/events",
        HTTP_ORIGIN="http://localhost:5173",
        HTTP_ACCESS_CONTROL_REQUEST_METHOD="GET",
    )
    assert preflight.headers.get("Access-Control-Allow-Origin") == "http://localhost:5173"

    response = client.get("/api/events", HTTP_ORIGIN="http://localhost:5173")
    assert response.headers.get("Access-Control-Allow-Origin") == "http://localhost:5173"


def test_cors_blocks_untrusted_origin():
    """Untrusted origins do not receive Access-Control-Allow-Origin."""
    client = APIClient()
    response = client.get("/api/events", HTTP_ORIGIN="https://evil.example.com")
    assert "Access-Control-Allow-Origin" not in response.headers
