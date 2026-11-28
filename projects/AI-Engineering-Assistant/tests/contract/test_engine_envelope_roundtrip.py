"""Serialization contract tests for the transport-neutral envelope."""

from ogwusearch_ai.contracts.engineering import EngineRequest, EngineResult, ExecutionStatus


def test_request_json_round_trip_preserves_opaque_payload() -> None:
    request = EngineRequest(
        engine="circuit-engine",
        operation="validate-circuit",
        payload={"nodes": ["0", "n1"], "metadata": {"source": "contract-test"}},
    )
    restored = EngineRequest.model_validate_json(request.model_dump_json())
    assert restored == request


def test_result_json_round_trip_preserves_provenance_and_failure() -> None:
    request = EngineRequest(engine="circuit-engine", operation="solve", payload={})
    result = EngineResult(
        request_id=request.request_id,
        engine=request.engine,
        status=ExecutionStatus.FAILED,
        engine_version="0.1.0",
        warnings=("warning retained",),
        errors=("solver failed",),
        assumptions=({"name": "reference-node", "value": "0"},),
        trace=({"step": 1, "detail": "validation"},),
        metadata={"correlation": "trace-001"},
    )
    restored = EngineResult.model_validate_json(result.model_dump_json())
    assert restored == result
    assert restored.status is ExecutionStatus.FAILED
    assert restored.errors == ("solver failed",)
