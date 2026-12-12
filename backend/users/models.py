from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Custom user model supporting an explicit admin role flag."""

    is_admin = models.BooleanField(default=False)
