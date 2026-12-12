from config.exceptions import ServiceError


def validate_positive_whole_number(value, field_name: str) -> int:
    """Validate that value is a strict integer (not bool/float/string) >= 1."""
    if isinstance(value, bool) or not isinstance(value, int) or value < 1:
        raise ServiceError(f"{field_name} must be a whole number of at least 1.")
    return value
