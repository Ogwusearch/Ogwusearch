"""Composition root and explicit dependency injection for the application."""

from dataclasses import dataclass

from ogwusearch_ai.application.ports.circuit_engine import CircuitEngine
from ogwusearch_ai.application.services.circuit_engine_operations import (
    CircuitEngineOperations,
)
from ogwusearch_ai.application.services.execute_engine_operation import ExecuteEngineOperation
from ogwusearch_ai.application.workflows.circuit_design import CircuitDesignWorkflow
from ogwusearch_ai.infrastructure.ogwusearch.unconfigured_circuit_engine import (
    UnconfiguredCircuitEngine,
)
from ogwusearch_ai.infrastructure.ogwusearch.unconfigured_engine import (
    UnconfiguredEngineeringEngine,
)


@dataclass(frozen=True, slots=True)
class ApplicationContainer:
    """Application dependencies created at the process boundary."""

    execute_engine_operation: ExecuteEngineOperation
    circuit_engine_operations: CircuitEngineOperations
    circuit_design_workflow: CircuitDesignWorkflow


def build_container(*, circuit_engine: CircuitEngine | None = None) -> ApplicationContainer:
    """Build application dependencies; unconfigured engine defaults fail closed."""

    generic_engine = UnconfiguredEngineeringEngine()
    selected_circuit_engine = circuit_engine or UnconfiguredCircuitEngine()
    circuit_operations = CircuitEngineOperations(engine=selected_circuit_engine)
    return ApplicationContainer(
        execute_engine_operation=ExecuteEngineOperation(engine=generic_engine),
        circuit_engine_operations=circuit_operations,
        circuit_design_workflow=CircuitDesignWorkflow(operations=circuit_operations),
    )
