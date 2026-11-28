"""Fail-closed circuit adapter used until a real transport is implemented."""

from ogwusearch_ai.contracts.circuit import (
    CircuitDefinition,
    CircuitValidationResult,
    LinearDcSolverResult,
)
from ogwusearch_ai.domain.errors import IntegrationNotConfigured


class UnconfiguredCircuitEngine:
    """Never fabricates successful validation or analysis outcomes."""

    async def validate_circuit(
        self,
        circuit: CircuitDefinition,
    ) -> CircuitValidationResult:
        raise IntegrationNotConfigured(
            "The TypeScript circuit-engine transport is not configured; "
            f"validateCircuit was not called for circuit={circuit.id!r}."
        )

    async def solve_linear_dc_circuit(
        self,
        circuit: CircuitDefinition,
    ) -> LinearDcSolverResult:
        raise IntegrationNotConfigured(
            "The TypeScript circuit-engine transport is not configured; "
            f"solveLinearDcCircuit was not called for circuit={circuit.id!r}."
        )
