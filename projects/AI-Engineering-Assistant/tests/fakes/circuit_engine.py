"""Canned test double for the CircuitEngine port; it does not perform engineering math."""

from ogwusearch_ai.contracts.circuit import (
    CircuitDefinition,
    CircuitValidationResult,
    LinearDcSolverResult,
)


class FakeCircuitEngine:
    """Returns caller-supplied fixture outcomes and records delegated operations."""

    def __init__(
        self,
        validation_result: CircuitValidationResult,
        solver_result: LinearDcSolverResult,
    ) -> None:
        self.validation_result = validation_result
        self.solver_result = solver_result
        self.validated: list[CircuitDefinition] = []
        self.solved: list[CircuitDefinition] = []

    async def validate_circuit(
        self,
        circuit: CircuitDefinition,
    ) -> CircuitValidationResult:
        self.validated.append(circuit)
        return self.validation_result

    async def solve_linear_dc_circuit(
        self,
        circuit: CircuitDefinition,
    ) -> LinearDcSolverResult:
        self.solved.append(circuit)
        return self.solver_result
