"""Fail-closed adapter used until a real integration contract is verified."""

from ogwusearch_ai.contracts.engineering import EngineRequest, EngineResult
from ogwusearch_ai.domain.errors import IntegrationNotConfigured


class UnconfiguredEngineeringEngine:
    """Placeholder adapter that never fabricates calculation results."""

    async def execute(self, request: EngineRequest) -> EngineResult:
        raise IntegrationNotConfigured(
            "Ogwusearch engineering integration is not configured. "
            f"No operation was sent to engine={request.engine!r}."
        )
