from BackEndFlask.errors.base import RubricAppError
from enums.http_status_codes import HttpStatus


class IncorrectTeamPassword(RubricAppError):
    """
    Raised when a team switch password does not match (400).

    Only for passwords with no account behind them. Never use it for login:
    use InvalidCredentialsException, which does not say which part was wrong.
    """

    def __init__(self):
        """Takes no arguments. The client sees "Incorrect password."."""
        super().__init__("Incorrect password.", HttpStatus.BAD_REQUEST)


class TeamPasswordNotSet(RubricAppError):
    """Raised when an assessment task has no team switch password set (400)."""

    def __init__(self):
        """Takes no arguments. The client sees "No team switch password set for this assessment task"."""
        super().__init__(
            "No team switch password set for this assessment task.",
            HttpStatus.BAD_REQUEST,
        )
