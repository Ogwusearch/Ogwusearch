import asyncio

import pytest

from ogwusearch_ai.application.container import build_container
from ogwusearch_ai.contracts.circuit import CircuitDefinition
from ogwusearch_ai.domain.errors import IntegrationNotConfigured


def test_container_wires_circuit_use_cases_to_fail_closed_adapter() -> None:
    container = build_container()
    circuit = CircuitDefinition.model_validate(
        {"id": "container-test", "nodes": [], "components": []}
    )

    with pytest.raises(IntegrationNotConfigured):
        asyncio.run(container.circuit_engine_operations.validate(circuit))


def test_container_accepts_explicit_circuit_engine_injection() -> None:
    from ogwusearch_ai.contracts.circuit import CircuitValidationResult

    class InjectedEngine:
        async def validate_circuit(self, circuit: CircuitDefinition) -> CircuitValidationResult:
            return CircuitValidationResult(valid=True, errors=(), warnings=(), issues=())

        async def solve_linear_dc_circuit(self, circuit: CircuitDefinition):
            raise AssertionError("solver was not expected in this test")

    engine = InjectedEngine()
    container = build_container(circuit_engine=engine)

    assert container.circuit_engine_operations.engine is engine
