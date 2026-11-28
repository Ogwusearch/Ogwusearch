"""Contract validation and payload-preservation tests."""

from uuid import uuid4

import pytest
from pydantic import ValidationError

from ogwusearch_ai.contracts.engineering import (
    EngineRequest,
    EngineResult,
    ExecutionStatus,
)


def test_request_rejects_empty_engine_name() -> None:
    with pytest.raises(ValidationError):
        EngineRequest(engine="", operation="calculate", payload={})


def test_request_rejects_unknown_envelope_fields() -> None:
    with pytest.raises(ValidationError):
        EngineRequest(engine="circuit-engine", operation="validate", payload={}, made_up=True)


def test_result_preserves_engine_payload_and_provenance() -> None:
    request_id = uuid4()
    raw_output = {"voltage": {"value": 12.0, "unit": "V"}, "engine_field": [1, 2, 3]}
    result = EngineResult(
        request_id=request_id,
        engine="circuit-engine",
        status=ExecutionStatus.SUCCEEDED,
        output=raw_output,
        engine_version="0.1.0",
        warnings=("reference node assumed by engine",),
        trace=({"step": "validation", "status": "passed"},),
    )
    assert result.output == raw_output
    assert result.engine_version == "0.1.0"
    assert result.warnings == ("reference node assumed by engine",)
    assert result.trace[0]["step"] == "validation"


def test_failed_result_is_representable_without_becoming_success() -> None:
    result = EngineResult(
        request_id=uuid4(),
        engine="circuit-engine",
        status=ExecutionStatus.FAILED,
        errors=("unsupported topology",),
    )
    assert result.status is ExecutionStatus.FAILED
    assert result.errors == ("unsupported topology",)
