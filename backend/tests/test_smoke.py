import pytest
from django.db import connection


@pytest.mark.django_db
def test_postgresql_engine_and_select_one():
    """Verify Django connects to PostgreSQL and executes SELECT 1."""
    assert connection.vendor == "postgresql"
    assert connection.settings_dict["ENGINE"] == "django.db.backends.postgresql"
    with connection.cursor() as cursor:
        cursor.execute("SELECT 1;")
        row = cursor.fetchone()
    assert row == (1,)
