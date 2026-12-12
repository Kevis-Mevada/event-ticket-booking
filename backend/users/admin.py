from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from users.models import User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    """Admin configuration for custom User model."""

    fieldsets = BaseUserAdmin.fieldsets + (
        ("Role", {"fields": ("is_admin",)}),
    )
    list_display = ("username", "email", "is_admin", "is_staff", "is_active")
