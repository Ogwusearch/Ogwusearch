import asyncio

import pytest
from tests.fakes.circuit_engine import FakeCircuitEngine

from ogwusearch_ai.application.services.circuit_engine_operations import CircuitEngineOperations
from ogwusearch_ai.contracts.circuit import (
    CircuitDefinition,
    CircuitValidationResult,
    LinearDcSolverError,
    LinearDcSolverFailure,
)


@pytest.fixture
def circuit() -> CircuitDefinition:
    return CircuitDefinition.model_validate(
        {
            "id": "service-fixture",
            "nodes": [{"id": "n1"}, {"id": "0", "isReference": True}],
            "components": [
                {
                    "id": "R1",
                    "kind": "resistor",
                    "terminals": {"positive": "n1", "negative": "0"},
                    "parameters": {"resistanceOhms": 1000},
                }
            ],
        }
    )


def test_validation_service_delegates_and_returns_engine_result_unchanged(
    circuit: CircuitDefinition,
) -> None:
    outcome = CircuitValidationResult(valid=True, errors=(), warnings=(), issues=())
    solver_outcome = LinearDcSolverFailure(
        success=False,
        errors=(LinearDcSolverError(code="SINGULAR_SYSTEM", message="fixture"),),
    )
    fake = FakeCircuitEngine(outcome, solver_outcome)
    service = CircuitEngineOperations(engine=fake)

    result = asyncio.run(service.validate(circuit))

    assert result is outcome
    assert fake.validated == [circuit]


def test_solver_service_delegates_without_performing_calculations(
    circuit: CircuitDefinition,
) -> None:
    validation_outcome = CircuitValidationResult(
        valid=True, errors=(), warnings=(), issues=()
    )
    solver_outcome = LinearDcSolverFailure(
        success=False,
        errors=(
            LinearDcSolverError(
                code="SINGULAR_SYSTEM",
                message="Synthetic test fixture: solver failure is preserved.",
            ),
        ),
    )
    fake = FakeCircuitEngine(validation_outcome, solver_outcome)
    service = CircuitEngineOperations(engine=fake)

    result = asyncio.run(service.solve_linear_dc(circuit))

    assert result is solver_outcome
    assert fake.solved == [circuit]
