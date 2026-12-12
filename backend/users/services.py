from django.contrib.auth import authenticate, get_user_model
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from config.exceptions import ServiceError


def _tokens_for_user(user) -> dict:
    """Issue JWT refresh and access tokens with role metadata."""
    refresh = RefreshToken.for_user(user)
    refresh["is_admin"] = bool(user.is_admin or user.is_staff)
    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token),
    }


def register_user(username: str, password: str, email: str = "") -> tuple:
    """Create a standard (non-admin) user and return user plus JWT tokens."""
    user_model = get_user_model()
    cleaned_username = (username or "").strip()
    if not cleaned_username:
        raise ServiceError("Username is required.")
    if not password:
        raise ServiceError("Password is required.")
    if user_model.objects.filter(username=cleaned_username).exists():
        raise ServiceError("A user with this username already exists.")

    user = user_model.objects.create_user(
        username=cleaned_username,
        email=(email or "").strip(),
        password=password,
        is_admin=False,
    )
    return user, _tokens_for_user(user)


def login_user(username: str, password: str) -> tuple:
    """Authenticate credentials and return user plus JWT tokens."""
    user = authenticate(username=(username or "").strip(), password=password or "")
    if user is None:
        raise ServiceError(
            "Invalid username or password.",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    if not user.is_active:
        raise ServiceError(
            "User account is disabled.",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )
    return user, _tokens_for_user(user)
