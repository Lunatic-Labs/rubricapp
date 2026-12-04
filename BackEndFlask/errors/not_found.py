from errors.base import RubricAppError
from enums.http_status_codes import HttpStatus


class AssessmentTaskNotFound(RubricAppError):
    """
    Raised when no assessment task matches the lookup (404).

    The client always sees "Corresponding assessment task not found."; the
    lookup value is kept on `attempted` for logging only and never reaches
    the client.

    Args:
        attempted (str | int | None): Optional email or id that was looked up,
            for developers to log. Never put in the client message.
    """

    def __init__(self, attempted: str | int | None = None):
        """
        Args:
            attempted (str | int | None): Optional email or id that was looked up,
                for developers to log. Never put in the client message.
        """
        super().__init__(
            "Corresponding assessment task not found.", HttpStatus.NOT_FOUND
        )
        self.attempted = attempted


class CourseNotFound(RubricAppError):
    """
    Raised when no course matches the lookup (404).

    The client always sees "Corresponding course not found"; the lookup
    value is kept on `attempted` for logging only and never reaches the
    client.

    Args:
        attempted (str | int | None): Optional id that was looked up, for
            developers to log. Never put in the client message.
    """

    def __init__(self, attempted: str | int | None = None):
        """
        Args:
            attempted (str | int | None): Optional id that was looked up,
                for developers to log. Never put in the client message.
        """
        super().__init__("Corresponding course not found", HttpStatus.NOT_FOUND)
        self.attempted = attempted
