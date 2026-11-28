"""Use cases for calling the authoritative circuit-engine port.

This service performs contract validation and delegation only. It does not contain
circuit validation rules or electrical calculations.
"""

from dataclasses import dataclass

from ogwusearch_ai.application.ports.circuit_engine import CircuitEngine
from ogwusearch_ai.contracts.circuit import (
    CircuitDefinition,
    CircuitValidationResult,
    LinearDcSolverResult,
)


@dataclass(frozen=True, slots=True)
class CircuitEngineOperations:
    engine: CircuitEngine

    async def validate(self, circuit: CircuitDefinition) -> CircuitValidationResult:
        """Delegate structural validation without reimplementing its rules."""
        return await self.engine.validate_circuit(circuit)

    async def solve_linear_dc(self, circuit: CircuitDefinition) -> LinearDcSolverResult:
        """Delegate linear DC analysis without duplicating the solver."""
        return await self.engine.solve_linear_dc_circuit(circuit)
