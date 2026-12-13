import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient


@pytest.mark.django_db
def test_register_creates_standard_user_and_returns_tokens():
    """Register creates a non-admin user and returns JWT tokens."""
    client = APIClient()
    response = client.post(
        "/api/auth/register",
        {
            "username": "alice",
            "email": "alice@example.com",
            "password": "StrongPassword123!",
            "is_admin": True,
        },
        format="json",
    )

    assert response.status_code == 201
    data = response.json()
    assert data["user"]["username"] == "alice"
    assert data["user"]["email"] == "alice@example.com"
    assert data["user"]["is_admin"] is False
    assert "access" in data
    assert "refresh" in data

    user_model = get_user_model()
    user = user_model.objects.get(username="alice")
    assert user.check_password("StrongPassword123!")
    assert user.is_admin is False


@pytest.mark.django_db
def test_register_rejects_duplicate_username():
    """Register rejects a username that already exists with a clear error."""
    user_model = get_user_model()
    user_model.objects.create_user(username="alice", password="Password123!")

    client = APIClient()
    response = client.post(
        "/api/auth/register",
        {"username": "alice", "email": "a@example.com", "password": "Password123!"},
        format="json",
    )

    assert response.status_code == 400
    assert "error" in response.json()


@pytest.mark.django_db
def test_register_rejects_missing_fields():
    """Register rejects payloads missing required fields."""
    client = APIClient()
    response = client.post("/api/auth/register", {"username": "bob"}, format="json")

    assert response.status_code == 400
    assert "error" in response.json()


@pytest.mark.django_db
def test_login_returns_tokens_and_admin_flag():
    """Login returns JWT tokens and accurate is_admin flag for standard and admin users."""
    user_model = get_user_model()
    user_model.objects.create_user(
        username="bob", email="bob@example.com", password="Password123!"
    )
    user_model.objects.create_user(
        username="adminuser",
        email="admin@example.com",
        password="Password123!",
        is_admin=True,
    )

    client = APIClient()
    res_user = client.post(
        "/api/auth/login",
        {"username": "bob", "password": "Password123!"},
        format="json",
    )
    assert res_user.status_code == 200
    assert res_user.json()["user"]["is_admin"] is False
    assert "access" in res_user.json()

    res_admin = client.post(
        "/api/auth/login",
        {"username": "adminuser", "password": "Password123!"},
        format="json",
    )
    assert res_admin.status_code == 200
    assert res_admin.json()["user"]["is_admin"] is True
    assert "access" in res_admin.json()


@pytest.mark.django_db
def test_login_rejects_invalid_credentials():
    """Login rejects wrong password with 401 and consistent JSON error."""
    user_model = get_user_model()
    user_model.objects.create_user(username="bob", password="Password123!")

    client = APIClient()
    response = client.post(
        "/api/auth/login",
        {"username": "bob", "password": "WrongPassword!"},
        format="json",
    )

    assert response.status_code == 401
    assert "error" in response.json()


@pytest.mark.django_db
def test_create_superuser_sets_is_admin_true():
    """create_superuser sets is_admin=True while create_user defaults to False."""
    user_model = get_user_model()
    regular = user_model.objects.create_user(username="reg", password="Password123!")
    superuser = user_model.objects.create_superuser(
        username="rootadmin",
        email="root@example.com",
        password="Password123!",
    )

    assert regular.is_admin is False
    assert superuser.is_admin is True
    assert superuser.is_staff is True
    assert superuser.is_superuser is True


@pytest.mark.django_db
def test_refresh_returns_new_access_token():
    """POST /api/auth/refresh exchanges a valid refresh token for a working access token."""
    user_model = get_user_model()
    user_model.objects.create_user(username="bob", password="Password123!")

    client = APIClient()
    login_res = client.post(
        "/api/auth/login",
        {"username": "bob", "password": "Password123!"},
        format="json",
    )
    refresh_token = login_res.json()["refresh"]

    refresh_res = client.post(
        "/api/auth/refresh",
        {"refresh": refresh_token},
        format="json",
    )
    assert refresh_res.status_code == 200
    new_access = refresh_res.json()["access"]
    assert new_access

    client.credentials(HTTP_AUTHORIZATION=f"Bearer {new_access}")
    events_res = client.get("/api/events")
    assert events_res.status_code == 200


@pytest.mark.django_db
def test_refresh_rejects_invalid_token_with_401():
    """POST /api/auth/refresh returns 401 when refresh token is invalid."""
    client = APIClient()
    response = client.post(
        "/api/auth/refresh",
        {"refresh": "not-a-valid-jwt"},
        format="json",
    )
    assert response.status_code == 401
    assert "error" in response.json()


@pytest.mark.django_db
def test_refresh_rejects_access_token_sent_as_refresh_with_401():
    """POST /api/auth/refresh rejects an access token with 401."""
    user_model = get_user_model()
    user_model.objects.create_user(username="bob", password="Password123!")

    client = APIClient()
    login_res = client.post(
        "/api/auth/login",
        {"username": "bob", "password": "Password123!"},
        format="json",
    )
    access_token = login_res.json()["access"]

    response = client.post(
        "/api/auth/refresh",
        {"refresh": access_token},
        format="json",
    )
    assert response.status_code == 401
    assert "error" in response.json()


@pytest.mark.django_db
def test_refresh_rejects_missing_field_with_400():
    """POST /api/auth/refresh returns 400 when refresh field is omitted."""
    client = APIClient()
    response = client.post("/api/auth/refresh", {}, format="json")
    assert response.status_code == 400
    assert "error" in response.json()
