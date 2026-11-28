"""Versioned circuit specification used by the Phase 2 workflow."""

from __future__ import annotations

from pydantic import Field, StrictInt, StrictStr

from ogwusearch_ai.contracts.circuit import CircuitDefinition
from ogwusearch_ai.contracts.engineering_types import (
    EngineeringAssumption,
    EngineeringContractModel,
    EngineeringMetadata,
)
from ogwusearch_ai.domain.requirements.models import CircuitRequirements


class CircuitSpecification(EngineeringContractModel):
    """A versioned circuit model paired with explicit engineering requirements.

    This is an assistant/application aggregate. It is not sent directly to the
    TypeScript REST endpoint: the ``circuit`` member is serialized using the
    existing CircuitDefinition contract, while requirements remain in Python.
    """

    specification_id: StrictStr = Field(min_length=1)
    circuit: CircuitDefinition
    requirements: CircuitRequirements
    revision: StrictInt = Field(default=1, ge=1)
    title: StrictStr | None = Field(default=None, min_length=1)
    project_id: StrictStr | None = Field(default=None, min_length=1)
    assumptions: tuple[EngineeringAssumption, ...] = ()
    metadata: EngineeringMetadata = Field(default_factory=EngineeringMetadata)
