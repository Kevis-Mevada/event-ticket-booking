from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken


def _client_for_user(user) -> APIClient:
    """Return an APIClient authenticated via JWT Bearer token for the given user."""
    client = APIClient()
    token = str(RefreshToken.for_user(user).access_token)
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    return client


@pytest.fixture
def standard_user(db):
    """Create and return a standard (non-admin) user."""
    user_model = get_user_model()
    return user_model.objects.create_user(
        username="attendee",
        email="attendee@example.com",
        password="Password123!",
        is_admin=False,
    )


@pytest.fixture
def other_user(db):
    """Create and return a second standard user."""
    user_model = get_user_model()
    return user_model.objects.create_user(
        username="otheruser",
        email="other@example.com",
        password="Password123!",
        is_admin=False,
    )


@pytest.fixture
def admin_user(db):
    """Create and return an admin user."""
    user_model = get_user_model()
    return user_model.objects.create_user(
        username="admin",
        email="admin@example.com",
        password="Password123!",
        is_admin=True,
    )


@pytest.fixture
def auth_client(standard_user) -> APIClient:
    """Authenticated APIClient for a standard user."""
    return _client_for_user(standard_user)


@pytest.fixture
def other_client(other_user) -> APIClient:
    """Authenticated APIClient for a second standard user."""
    return _client_for_user(other_user)


@pytest.fixture
def admin_client(admin_user) -> APIClient:
    """Authenticated APIClient for an admin user."""
    return _client_for_user(admin_user)


@pytest.fixture
def future_dt():
    """Return a timezone-aware datetime in the future."""
    return timezone.now() + timedelta(days=7)


@pytest.fixture
def past_dt():
    """Return a timezone-aware datetime in the past."""
    return timezone.now() - timedelta(days=2)
