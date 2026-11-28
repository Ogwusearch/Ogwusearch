"""Application service tests using an in-test port implementation."""

import asyncio
from uuid import uuid4

import pytest

from ogwusearch_ai.application.services.execute_engine_operation import ExecuteEngineOperation
from ogwusearch_ai.contracts.engineering import EngineRequest, EngineResult, ExecutionStatus
from ogwusearch_ai.domain.errors import EngineContractViolation


class StubEngineeringEngine:
    def __init__(self, result: EngineResult) -> None:
        self.result = result
        self.received: EngineRequest | None = None

    async def execute(self, request: EngineRequest) -> EngineResult:
        self.received = request
        return self.result


def test_service_returns_engine_result_without_recalculation() -> None:
    request = EngineRequest(engine="circuit-engine", operation="validate", payload={"x": 1})
    expected = EngineResult(
        request_id=request.request_id,
        engine=request.engine,
        status=ExecutionStatus.SUCCEEDED,
        output={"authoritative": True},
        metadata={"source": "test-double"},
    )
    adapter = StubEngineeringEngine(expected)
    actual = asyncio.run(ExecuteEngineOperation(adapter).execute(request))
    assert actual is expected
    assert adapter.received is request


def test_service_preserves_failed_engine_outcome() -> None:
    request = EngineRequest(engine="circuit-engine", operation="solve", payload={})
    failed = EngineResult(
        request_id=request.request_id,
        engine=request.engine,
        status=ExecutionStatus.FAILED,
        errors=("solver failed",),
    )
    actual = asyncio.run(ExecuteEngineOperation(StubEngineeringEngine(failed)).execute(request))
    assert actual.status is ExecutionStatus.FAILED
    assert actual.errors == ("solver failed",)


def test_service_rejects_mismatched_request_id() -> None:
    request = EngineRequest(engine="circuit-engine", operation="solve", payload={})
    incorrect = EngineResult(
        request_id=uuid4(),
        engine=request.engine,
        status=ExecutionStatus.SUCCEEDED,
    )
    with pytest.raises(EngineContractViolation):
        asyncio.run(ExecuteEngineOperation(StubEngineeringEngine(incorrect)).execute(request))


def test_service_rejects_mismatched_engine_name() -> None:
    request = EngineRequest(engine="circuit-engine", operation="solve", payload={})
    incorrect = EngineResult(
        request_id=request.request_id,
        engine="another-engine",
        status=ExecutionStatus.SUCCEEDED,
    )
    with pytest.raises(EngineContractViolation):
        asyncio.run(ExecuteEngineOperation(StubEngineeringEngine(incorrect)).execute(request))
