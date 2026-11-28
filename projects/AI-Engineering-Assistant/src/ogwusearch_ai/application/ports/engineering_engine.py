"""Port for the authoritative Ogwusearch deterministic engineering infrastructure."""

from typing import Protocol

from ogwusearch_ai.contracts.engineering import EngineRequest, EngineResult


class EngineeringEngine(Protocol):
    """A verified adapter must implement this asynchronous operation."""

    async def execute(self, request: EngineRequest) -> EngineResult:
        """Execute the named engine operation and return its recorded outcome."""
        ...
