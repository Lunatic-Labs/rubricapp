from BackEndFlask.errors.base import RubricAppError
from enums.http_status_codes import HttpStatus


class MissingParameters(RubricAppError):
    """
    Raised when a request leaves out required parameters (400).

    The client sees "Missing Information: <message>".

    Args:
        message (str): Names only what is missing, e.g. "password, assessment_task_id".
    """

    def __init__(self, message: str):
        """
        Args:
            message (str): Names only what is missing, e.g. "password, assessment_task_id".
        """
        super().__init__("Missing Information: " + message, HttpStatus.BAD_REQUEST)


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

    def __init__(self, feild: str, type_expected: str, received: any):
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
