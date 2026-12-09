from typing import Any

from BackEndFlask.errors.base import RubricAppError
from enums.http_status_codes import HttpStatus


class MissingParameters(RubricAppError):
    """
    Raised when a request leaves out required parameters (400).

    The client sees "Missing Information: <names>", with the names joined by
    ", ". Pass each name as its own argument; unpack a list with `*`.

    Args:
        *names (str): Names of the missing parameters, e.g. "password",
            "assessment_task_id". Must not be empty.

    Example:
        raise MissingParameters("Assessment task ID")
        raise MissingParameters(*missing)
    """

    def __init__(self, *names: str):
        """
        Args:
            *names (str): Names of the missing parameters. Each must be a
                string; do not pass a list directly, unpack it with `*`.

        Raises:
            ValueError: If no names are given.
        """
        if not names:
            raise ValueError("MissingParameters; Developer side error.")
        super().__init__(
            "Missing Information: " + ", ".join(names), HttpStatus.BAD_REQUEST
        )


class InvalidType(RubricAppError):
    """
    Raised when a request field has the wrong type (400).

    The client sees e.g. "Expected password to be of type str, got int."
    Only the type name of the received value is used, never the value.

    Args:
        field (str): Name of the offending field.
        expected (str): Name of the type the field must have, e.g. "str".
        received (Any): The value that was actually sent.
    """

    def __init__(self, feild: str, type_expected: str, received: Any):
        """
        Args:
            field (str): Name of the offending field.
            expected (str): Name of the type the field must have, e.g. "str".
            received (Any): The value that was actually sent.
        """
        super().__init__(
            f"Expected {feild} to be of type {type_expected}, got {type(received).__name__}.",
            HttpStatus.BAD_REQUEST,
        )


class InvalidNumberOfTeams(RubricAppError):
    """
    Raised when the number of teams is not a whole number above zero (400).

    The client always sees "Number of teams must be greater than 0."; the
    rejected value is never put in the message.
    """

    def __init__(self):
        """Takes no arguments."""
        super().__init__(
            "Number of teams must be greater than 0.", HttpStatus.BAD_REQUEST
        )


class InvalidMaxTeamSize(RubricAppError):
    """
    Raised when the maximum team size is not a whole number above zero (400).

    The client always sees "Number of people on a team must be greater than 0.";
    the rejected value is never put in the message.
    """

    def __init__(self):
        """Takes no arguments."""
        super().__init__(
            "Number of people on a team must be greater than 0.",
            HttpStatus.BAD_REQUEST,
        )


class InvalidDateFormat(RubricAppError):
    """Raised when a date field is not a correctly formatted UTC timestamp (400).

    The client sees "<invalid_field> is not in the correct UTC format." The
    rejected value is never put in the message.

    Args:
        invalid_field (str): Name of the request field that failed to parse,
            e.g. "due_date".
    """

    def __init__(self, invalid_field: str):
        """Builds the client-facing message and sets the 400 status.

        Args:
            invalid_field (str): Name of the request field that failed to
                parse, e.g. "due_date".
        """
        super().__init__(
            f"{invalid_field} must be a UTC timestamp like 2026-01-31T12:00:00.000Z.",
            HttpStatus.BAD_REQUEST,
        )
