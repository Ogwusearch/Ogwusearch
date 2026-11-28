"""Use case for invoking an injected deterministic engineering engine."""

from ogwusearch_ai.application.ports.engineering_engine import EngineeringEngine
from ogwusearch_ai.contracts.engineering import EngineRequest, EngineResult
from ogwusearch_ai.domain.errors import EngineContractViolation


class ExecuteEngineOperation:
    """Invoke the engine port and enforce only transport-envelope invariants."""

    def __init__(self, engine: EngineeringEngine) -> None:
        self._engine = engine

    async def execute(self, request: EngineRequest) -> EngineResult:
        result = await self._engine.execute(request)
        if result.request_id != request.request_id:
            raise EngineContractViolation(
                "Engine response request_id does not match the submitted request"
            )
        if result.engine != request.engine:
            raise EngineContractViolation(
                "Engine response engine does not match the submitted engine"
            )
        # Preserve failed outcomes exactly; never turn an error into a success.
        return result
