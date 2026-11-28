"""Injectable UTC clock helper."""

from datetime import UTC, datetime
from typing import Protocol


class Clock(Protocol):
    def now(self) -> datetime:
        """Return an offset-aware UTC timestamp."""
        ...


class SystemClock:
    def now(self) -> datetime:
        return datetime.now(UTC)
