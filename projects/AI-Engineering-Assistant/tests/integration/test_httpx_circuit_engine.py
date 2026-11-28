"""HTTPX transport tests using an in-process mock transport (no fake calculations)."""

from __future__ import annotations

import asyncio
import json
from typing import Any

import httpx
import pytest
from pydantic import SecretStr

from ogwusearch_ai.contracts.circuit import (
    CircuitDefinition,
    LinearDcSolverFailure,
    LinearDcSolverSuccess,
)
from ogwusearch_ai.domain.errors import EngineContractViolation, IntegrationNotConfigured
from ogwusearch_ai.infrastructure.ogwusearch.httpx_circuit_engine import (
    EngineeringApiRequestError,
    EngineeringApiUnavailable,
    HttpxCircuitEngine,
    StaticBearerTokenProvider,
)

CIRCUIT_PAYLOAD = {
    "id": "dc-source-resistor-load",
    "nodes": [
        {"id": "gnd", "isReference": True},
        {"id": "supply"},
    ],
    "components": [
        {
            "id": "R1",
            "kind": "resistor",
            "terminals": {"positive": "supply", "negative": "gnd"},
            "parameters": {"resistanceOhms": 1000},
        },
        {
            "id": "V1",
            "kind": "voltage-source",
            "terminals": {"positive": "supply", "negative": "gnd"},
            "parameters": {"voltageVolts": 12},
        },
    ],
}

VALIDATION_RESPONSE = {
    "valid": True,
    "errors": [],
    "warnings": [],
    "issues": [],
}

SOLVER_SUCCESS_RESPONSE = {
    "success": True,
    "errors": [],
    "analysis": {
        "referenceNodeId": "gnd",
        "nodeVoltages": {"gnd": 0, "supply": 12},
        "branchResults": {
            "R1": {
                "voltageVolts": 12,
                "currentAmps": 0.012,
                "powerWatts": 0.144,
            },
            "V1": {
                "voltageVolts": 12,
                "currentAmps": -0.012,
                "powerWatts": -0.144,
            },
        },
    },
}


@pytest.fixture

def circuit() -> CircuitDefinition:
    return CircuitDefinition.model_validate(CIRCUIT_PAYLOAD)


def make_engine(
    handler: Any,
    token: str = "test-token-123",
) -> tuple[HttpxCircuitEngine, httpx.AsyncClient]:
    client = httpx.AsyncClient(
        base_url="http://engineering-api.test",
        transport=httpx.MockTransport(handler),
    )
    engine = HttpxCircuitEngine(
        client,
        StaticBearerTokenProvider(SecretStr(token)),
    )
    return engine, client


def test_validation_posts_typescript_camel_case_contract_and_parses_result(
    circuit: CircuitDefinition,
) -> None:
    observed: dict[str, Any] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        observed["path"] = request.url.path
        observed["method"] = request.method
        observed["authorization"] = request.headers.get("authorization")
        observed["payload"] = json.loads(request.content)
        return httpx.Response(200, json=VALIDATION_RESPONSE)

    engine, client = make_engine(handler)
    try:
        result = asyncio.run(engine.validate_circuit(circuit))
    finally:
        asyncio.run(client.aclose())

    assert observed["path"] == "/api/v1/circuits/validate"
    assert observed["method"] == "POST"
    assert observed["authorization"] == "Bearer test-token-123"
    assert observed["authorization"] != "*" * 6
    assert observed["payload"] == CIRCUIT_PAYLOAD
    assert result.valid is True
    assert result.errors == ()


def test_dc_analysis_posts_to_authoritative_solver_and_preserves_result(
    circuit: CircuitDefinition,
) -> None:
    observed: dict[str, Any] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        observed["path"] = request.url.path
        observed["payload"] = json.loads(request.content)
        return httpx.Response(200, json=SOLVER_SUCCESS_RESPONSE)

    engine, client = make_engine(handler)
    try:
        result = asyncio.run(engine.solve_linear_dc_circuit(circuit))
    finally:
        asyncio.run(client.aclose())

    assert observed["path"] == "/api/v1/circuits/analyze/dc"
    assert observed["payload"] == CIRCUIT_PAYLOAD
    assert isinstance(result, LinearDcSolverSuccess)
    assert result.analysis.node_voltages["supply"] == 12
    assert result.analysis.branch_results["R1"].current_amps == 0.012


def test_solver_failure_is_returned_as_failure_not_raised_as_success(
    circuit: CircuitDefinition,
) -> None:
    failure_payload = {
        "success": False,
        "errors": [
            {
                "code": "UNSUPPORTED_COMPONENT",
                "message": 'Component "Q1" of kind "bjt" is not supported by the linear DC solver.',
                "path": "components.0.kind",
            }
        ],
    }

    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=failure_payload)

    engine, client = make_engine(handler)
    try:
        result = asyncio.run(engine.solve_linear_dc_circuit(circuit))
    finally:
        asyncio.run(client.aclose())

    assert isinstance(result, LinearDcSolverFailure)
    assert result.success is False
    assert result.errors[0].code == "UNSUPPORTED_COMPONENT"


def test_http_error_preserves_status_code_and_api_request_id(
    circuit: CircuitDefinition,
) -> None:
    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            403,
            headers={"x-request-id": "request-123"},
            json={
                "error": {
                    "code": "FORBIDDEN",
                    "message": "The identity is not permitted to perform this operation.",
                    "requestId": "request-123",
                }
            },
        )

    engine, client = make_engine(handler)
    try:
        with pytest.raises(EngineeringApiRequestError) as captured:
            asyncio.run(engine.validate_circuit(circuit))
    finally:
        asyncio.run(client.aclose())

    assert captured.value.status_code == 403
    assert captured.value.code == "FORBIDDEN"
    assert captured.value.request_id == "request-123"


def test_http_error_does_not_expose_untrusted_message_or_unsafe_identifiers(
    circuit: CircuitDefinition,
) -> None:
    secret_detail = "internal-secret-value"
    long_controlled_id = "bad\\nrequest-id-" + ("x" * 200)

    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            502,
            json={
                "error": {
                    "code": "INVALID CODE\\n" + ("x" * 200),
                    "message": f"Upstream diagnostic: {secret_detail}",
                    "requestId": long_controlled_id,
                }
            },
        )

    engine, client = make_engine(handler)
    try:
        with pytest.raises(EngineeringApiRequestError) as captured:
            asyncio.run(engine.validate_circuit(circuit))
    finally:
        asyncio.run(client.aclose())

    assert captured.value.status_code == 502
    assert captured.value.code == "ENGINEERING_API_HTTP_ERROR"
    assert captured.value.message == "The engineering API rejected the request."
    assert captured.value.request_id is None
    assert secret_detail not in str(captured.value)


def test_timeout_is_reported_as_api_unavailable(circuit: CircuitDefinition) -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("test timeout", request=request)

    engine, client = make_engine(handler)
    try:
        with pytest.raises(EngineeringApiUnavailable, match="timed out"):
            asyncio.run(engine.validate_circuit(circuit))
    finally:
        asyncio.run(client.aclose())


def test_invalid_success_payload_is_a_contract_violation(
    circuit: CircuitDefinition,
) -> None:
    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"valid": "yes", "errors": []})

    engine, client = make_engine(handler)
    try:
        with pytest.raises(EngineContractViolation):
            asyncio.run(engine.validate_circuit(circuit))
    finally:
        asyncio.run(client.aclose())


def test_unknown_component_kind_can_reach_authoritative_validator() -> None:
    payload = {
        "id": "unknown-kind",
        "nodes": [{"id": "0", "isReference": True}, {"id": "n1"}],
        "components": [
            {
                "id": "Q1",
                "kind": "custom-unknown-kind",
                "terminals": {"positive": "n1"},
                "parameters": {},
            }
        ],
    }
    parsed = CircuitDefinition.model_validate(payload)
    assert parsed.components[0].kind == "custom-unknown-kind"
    assert parsed.model_dump(mode="json", by_alias=True, exclude_unset=True) == payload


def test_empty_token_from_provider_fails_closed(circuit: CircuitDefinition) -> None:
    class EmptyTokenProvider:
        async def get_access_token(self) -> str:
            return "  "

    def handler(_request: httpx.Request) -> httpx.Response:
        pytest.fail("HTTP request must not be sent with an empty token")

    client = httpx.AsyncClient(
        base_url="http://engineering-api.test",
        transport=httpx.MockTransport(handler),
    )
    engine = HttpxCircuitEngine(client, EmptyTokenProvider())
    try:
        with pytest.raises(IntegrationNotConfigured):
            asyncio.run(engine.validate_circuit(circuit))
    finally:
        asyncio.run(client.aclose())


def test_unauthenticated_api_response_preserves_authentication_error(
    circuit: CircuitDefinition,
    caplog: pytest.LogCaptureFixture,
) -> None:
    token = "test-token-123"

    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            401,
            json={
                "error": {
                    "code": "UNAUTHENTICATED",
                    "message": f"Access token {token} is invalid or expired.",
                    "requestId": "auth-request-1",
                }
            },
        )

    engine, client = make_engine(handler, token)
    try:
        with pytest.raises(EngineeringApiRequestError) as captured:
            asyncio.run(engine.validate_circuit(circuit))
    finally:
        asyncio.run(client.aclose())

    assert captured.value.status_code == 401
    assert captured.value.code == "UNAUTHENTICATED"
    assert captured.value.request_id == "auth-request-1"
    assert token not in str(captured.value)
    assert token not in caplog.text
