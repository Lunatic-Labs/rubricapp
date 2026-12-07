import pytz
from zoneinfo import ZoneInfo
from datetime import datetime, timezone

from constants.DateTime import UTC_TIMESTAMP_FORMAT
from errors.validation import InvalidDateFormat, InvalidType

timezone_list = {
    "PST": "America/Los_Angeles",
    "PDT": "America/Los_Angeles",
    "MST": "America/Denver",
    "MDT": "America/Denver",
    "CST": "America/Chicago",
    "CDT": "America/Chicago",
    "EST": "America/New_York",
    "EDT": "America/New_York",
}

def parse_and_convert_timezone(time_str, assessment_task, timezone = None):
    """
    Description:
    Parse and convert a time string to the chosen assessment task's timezone.
    
    Parameters:
    time_str: Format time string in UTC (default time)
    assessment_task: AssessmentTask object
    
    Returns:
    Timezone-aware datetime in the assessment task's timezone
    """

    if time_str.endswith("Z"):
        time_str = time_str[:-1]

    if "." not in time_str:
        time_str = time_str + ".000"

    time_str = time_str + "Z"

    # Parse the time string into a UTC datetime object
    utc_time = datetime.strptime(time_str, '%Y-%m-%dT%H:%M:%S.%fZ').replace(tzinfo=pytz.UTC)

    # Handles the conversion of the chosen assessment task timezone.
    # Supports both IANA format (e.g. "America/New_York") and legacy abbreviations (e.g. "EST").
    if assessment_task and assessment_task.time_zone:
        tz_str = assessment_task.time_zone
        if "/" in tz_str:
            iana_tz = tz_str
        else:
            iana_tz = timezone_list.get(tz_str, "UTC")
        pytz_timezone = pytz.timezone(iana_tz)
        return utc_time.astimezone(pytz_timezone)

    return utc_time.astimezone(pytz.UTC)

def ensure_utc_datetime(dt):
    """
    Ensure a datetime object is timezone-aware and in UTC.
    If dt is a string, parse it as UTC.
    """
    if dt is None:
        return None
    if isinstance(dt, str):
        # Accepts ISO format with or without Z
        if dt.endswith("Z"):
            dt = dt[:-1]
        try:
            dt_obj = datetime.fromisoformat(dt)
        except Exception:
            dt_obj = datetime.strptime(dt, '%Y-%m-%dT%H:%M:%S.%f')
        return dt_obj.replace(tzinfo=timezone.utc)
    if getattr(dt, "tzinfo", None) is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def parse_utc_timestamp(value: str, field_name: str) -> datetime:
    """Parses a client-sent UTC timestamp.

    Expects the format produced by JavaScript's `toISOString()`, for example
    "2026-01-31T12:00:00.000Z".

    Args:
        value (str): The timestamp string to parse.
        field_name (str): Name of the request field being parsed. Used in the error
            message so the client knows which field was rejected.

    Returns:
        datetime: A naive datetime holding the UTC time.

    Raises:
        InvalidType: If `value` is not a str.
        InvalidDateFormat: If `value` does not match `UTC_TIMESTAMP_FORMAT`.
    """
    if not isinstance(value, str):
        raise InvalidType(field_name, "str", value)
    try:
        return datetime.strptime(value, UTC_TIMESTAMP_FORMAT)
    except ValueError:
        raise InvalidDateFormat(field_name) from None

