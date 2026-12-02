"""
Base class for every error the RubricApp deliberately raises.

RubricAppError is the single root. A route catches it to separate expected
failures (client-safe message, own HTTP status) from unexpected ones
(log, return a generic 500).

Conventions:
    - `message` is client-facing. Never put query text, schema details,
      stack information or the text of a wrapped exception in it.
    - `status` is the HTTP status the error maps to, set as a class
      attribute so the mapping is readable where the error is defined.
    - Keep the families small. Add specific errors as subclasses in the
      module for their area (Email.py, Requests.py, ...).
"""

from enums.http_status_codes import HttpStatus


class RubricAppError(Exception):
    """
    Raised for an expected failure that is safe to report to the client.

    Carries a client-safe message and the HTTP status the failure maps to.
    Construction is validated, so a mistake such as a blank message or a
    non-error status fails at the raise site instead of reaching the client.

    Args:
        message (str): Client-safe description of what went wrong. Must be a
            non-empty string.
        http_status (HttpStatus): Status the error maps to. Must be an
            `HttpStatus` member with a value of 400 or above.

    Attributes:
        message (str): The client-safe description.
        http_status (int): The status code as a plain int, ready to pass to
            `create_bad_response`.

    Raises:
        TypeError: If `message` is not a str or `http_status` is not an
            `HttpStatus`.
        ValueError: If `message` is blank or `http_status` is below 400.
    """

    def __init__(self, message: str, http_status: HttpStatus):
        """
        Validate the arguments, then store the message and the status code.

        Args:
            message (str): Client-safe description of what went wrong.
            http_status (HttpStatus): Error status this failure maps to.

        Raises:
            TypeError: If an argument has the wrong type.
            ValueError: If `message` is blank or `http_status` is not an
                error code.
        """
        super().__init__(message)
        self._validateParams(message, http_status)
        self.message = message
        self.http_status = http_status.value

    def __str__(self) -> str:
        """
        Returns:
            str: Only the client-safe message, with no class name or status.
        """
        return self.message

    @staticmethod
    def _validateParams(message: str, http_status: HttpStatus) -> None:
        """
        Check the constructor arguments. Called by `__init__` before anything
        is stored.

        The type of each argument is checked before its value, so the value
        checks can safely call `.strip()` and `.value`.

        Args:
            message (str): The message to validate.
            http_status (HttpStatus): The status to validate.

        Raises:
            TypeError: If `message` is not a str or `http_status` is not an
                `HttpStatus` member.
            ValueError: If `message` is empty or whitespace, or `http_status`
                is below 400.
        """
        if not isinstance(message, str):
            raise TypeError(
                f"message must be a client side ready string, got {type(message).__name__}"
            )
        if not isinstance(http_status, HttpStatus):
            raise TypeError(
                f"http_status must be of type HttpStatus, got {type(http_status).__name__}"
            )
        if not message.strip():
            raise ValueError("message must not be empty")
        if http_status.value < HttpStatus.BAD_REQUEST.value:
            raise ValueError(
                f"RubricAppError needs an error status, got {http_status.name}({http_status.value})"
            )
