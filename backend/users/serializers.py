from django.contrib.auth import get_user_model
from rest_framework import serializers


class UserSummarySerializer(serializers.ModelSerializer):
    """Public representation of an authenticated user."""

    is_admin = serializers.SerializerMethodField()

    class Meta:
        model = get_user_model()
        fields = ("id", "username", "email", "is_admin")

    def get_is_admin(self, obj) -> bool:
        return bool(obj.is_admin or obj.is_staff)


class RegisterSerializer(serializers.Serializer):
    """Input validation for user registration."""

    username = serializers.CharField(max_length=150)
    email = serializers.EmailField(required=False, allow_blank=True, default="")
    password = serializers.CharField(write_only=True, min_length=1)


class LoginSerializer(serializers.Serializer):
    """Input validation for user login."""

    username = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, min_length=1)
