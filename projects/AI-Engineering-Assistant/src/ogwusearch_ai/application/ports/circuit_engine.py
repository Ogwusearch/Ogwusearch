"""Application port for the existing deterministic TypeScript circuit engine."""

from typing import Protocol

from ogwusearch_ai.contracts.circuit import (
    CircuitDefinition,
    CircuitValidationResult,
    LinearDcSolverResult,
)


class CircuitEngine(Protocol):
    """Typed boundary; production transport remains pending until implemented in TS."""

    async def validate_circuit(
        self,
        circuit: CircuitDefinition,
    ) -> CircuitValidationResult:
        """Return the authoritative result of TypeScript ``validateCircuit``."""
        ...

    async def solve_linear_dc_circuit(
        self,
        circuit: CircuitDefinition,
    ) -> LinearDcSolverResult:
        """Return the authoritative result of TypeScript ``solveLinearDcCircuit``."""
        ...
