"""Typed requirements for deterministic circuit-engineering workflows.

These are application/domain requirements, not replacements for the TypeScript
circuit-engine wire contracts. Component and topology validity remain authoritative
in @ogwusearch/circuit-engine.
"""

from __future__ import annotations

import math
from typing import Literal

from pydantic import Field, StrictFloat, StrictInt, StrictStr, model_validator

from ogwusearch_ai.contracts.engineering_types import EngineeringContractModel

type RequirementQuantity = Literal[
    "node_voltage_v",
    "branch_voltage_v",
    "branch_current_a",
    "branch_power_w",
]
type RequirementNumber = StrictInt | StrictFloat


class MeasurementRequirement(EngineeringContractModel):
    """A measurable acceptance criterion tied to one circuit node or component.

    ``expected`` is compared with an absolute ``tolerance``. ``minimum`` and
    ``maximum`` are inclusive bounds. All supplied conditions must be satisfied.
    The values are criteria only; this model performs no electrical calculation.
    """

    quantity: RequirementQuantity
    target_id: StrictStr = Field(min_length=1)
    expected: RequirementNumber | None = None
    tolerance: RequirementNumber | None = None
    minimum: RequirementNumber | None = None
    maximum: RequirementNumber | None = None

    @model_validator(mode="after")
    def validate_bounds(self) -> MeasurementRequirement:
        values = (self.expected, self.tolerance, self.minimum, self.maximum)
        for value in values:
            if value is not None and not math.isfinite(float(value)):
                raise ValueError("measurement requirement values must be finite")
        if all(value is None for value in (self.expected, self.minimum, self.maximum)):
            raise ValueError("at least one of expected, minimum, or maximum is required")
        if self.tolerance is not None and self.expected is None:
            raise ValueError("tolerance is only valid when expected is supplied")
        if self.tolerance is not None and self.tolerance < 0:
            raise ValueError("tolerance cannot be negative")
        if (
            self.minimum is not None
            and self.maximum is not None
            and self.minimum > self.maximum
        ):
            raise ValueError("minimum cannot exceed maximum")
        if self.expected is not None:
            if self.minimum is not None and self.expected < self.minimum:
                raise ValueError("expected value is below the minimum bound")
            if self.maximum is not None and self.expected > self.maximum:
                raise ValueError("expected value is above the maximum bound")
        return self


class CircuitRequirements(EngineeringContractModel):
    """User/engineer intent and measurable constraints for a circuit specification."""

    objective: StrictStr | None = Field(default=None, min_length=1)
    analysis_type: StrictStr | None = Field(default=None, min_length=1)
    reference_node_id: StrictStr | None = Field(default=None, min_length=1)
    required_node_ids: tuple[StrictStr, ...] = ()
    required_component_ids: tuple[StrictStr, ...] = ()
    acceptance_criteria: tuple[MeasurementRequirement, ...] = ()

    @model_validator(mode="after")
    def validate_unique_references(self) -> CircuitRequirements:
        if len(set(self.required_node_ids)) != len(self.required_node_ids):
            raise ValueError("required_node_ids cannot contain duplicates")
        if len(set(self.required_component_ids)) != len(self.required_component_ids):
            raise ValueError("required_component_ids cannot contain duplicates")
        criterion_keys = [
            (criterion.quantity, criterion.target_id)
            for criterion in self.acceptance_criteria
        ]
        if len(set(criterion_keys)) != len(criterion_keys):
            raise ValueError(
                "acceptance_criteria must contain at most one criterion per quantity and target"
            )
        return self
