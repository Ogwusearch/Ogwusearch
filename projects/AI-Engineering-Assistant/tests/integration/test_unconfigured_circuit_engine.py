import asyncio

import pytest

from ogwusearch_ai.application.services.circuit_engine_operations import CircuitEngineOperations
from ogwusearch_ai.contracts.circuit import CircuitDefinition
from ogwusearch_ai.domain.errors import IntegrationNotConfigured
from ogwusearch_ai.infrastructure.ogwusearch.unconfigured_circuit_engine import (
    UnconfiguredCircuitEngine,
)


@pytest.fixture
def circuit() -> CircuitDefinition:
    return CircuitDefinition.model_validate(
        {
            "id": "pending-integration",
            "nodes": [{"id": "0", "isReference": True}],
            "components": [],
        }
    )


def test_unconfigured_validation_fails_closed(circuit: CircuitDefinition) -> None:
    service = CircuitEngineOperations(engine=UnconfiguredCircuitEngine())

    with pytest.raises(IntegrationNotConfigured, match="validateCircuit was not called"):
        asyncio.run(service.validate(circuit))


def test_unconfigured_solver_fails_closed(circuit: CircuitDefinition) -> None:
    service = CircuitEngineOperations(engine=UnconfiguredCircuitEngine())

    with pytest.raises(IntegrationNotConfigured, match="solveLinearDcCircuit was not called"):
        asyncio.run(service.solve_linear_dc(circuit))
