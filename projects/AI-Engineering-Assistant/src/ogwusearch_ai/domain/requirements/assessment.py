"""Pure, deterministic assessment of requirement completeness and references."""

from __future__ import annotations

from enum import StrEnum

from pydantic import StrictStr

from ogwusearch_ai.contracts.engineering_types import EngineeringContractModel
from ogwusearch_ai.domain.circuits.specification import CircuitSpecification


class RequirementsReadiness(StrEnum):
    READY = "ready"
    INCOMPLETE = "incomplete"
    INVALID = "invalid"


class RequirementFinding(EngineeringContractModel):
    code: StrictStr
    message: StrictStr
    path: StrictStr


class RequirementsAssessment(EngineeringContractModel):
    readiness: RequirementsReadiness
    missing_fields: tuple[StrictStr, ...] = ()
    errors: tuple[RequirementFinding, ...] = ()
    warnings: tuple[RequirementFinding, ...] = ()

    @property
    def can_proceed(self) -> bool:
        return self.readiness is RequirementsReadiness.READY


def assess_requirements(specification: CircuitSpecification) -> RequirementsAssessment:
    """Check required intent and references without reimplementing topology rules."""

    requirements = specification.requirements
    circuit = specification.circuit
    missing: list[str] = []
    errors: list[RequirementFinding] = []
    warnings: list[RequirementFinding] = []

    if requirements.objective is None or not requirements.objective.strip():
        missing.append("requirements.objective")
    if requirements.analysis_type is None:
        missing.append("requirements.analysis_type")
    elif requirements.analysis_type != "linear_dc":
        errors.append(
            RequirementFinding(
                code="UNSUPPORTED_ANALYSIS_TYPE",
                message=(
                    f"Analysis type {requirements.analysis_type!r} is not supported by "
                    "the current circuit-engine workflow; only 'linear_dc' is available."
                ),
                path="requirements.analysis_type",
            )
        )
    if requirements.reference_node_id is None:
        missing.append("requirements.reference_node_id")
    else:
        reference = next(
            (node for node in circuit.nodes if node.id == requirements.reference_node_id),
            None,
        )
        if reference is None:
            errors.append(
                RequirementFinding(
                    code="REFERENCE_NODE_NOT_FOUND",
                    message=(
                        f"Required reference node {requirements.reference_node_id!r} "
                        "does not exist in the circuit specification."
                    ),
                    path="requirements.reference_node_id",
                )
            )
        elif reference.is_reference is not True:
            errors.append(
                RequirementFinding(
                    code="REFERENCE_NODE_NOT_MARKED",
                    message=(
                        f"Node {requirements.reference_node_id!r} is not marked as "
                        "the circuit reference node."
                    ),
                    path="requirements.reference_node_id",
                )
            )

    node_ids = {node.id for node in circuit.nodes}
    component_ids = {component.id for component in circuit.components}

    for node_id in requirements.required_node_ids:
        if node_id not in node_ids:
            errors.append(
                RequirementFinding(
                    code="REQUIRED_NODE_NOT_FOUND",
                    message=f"Required node {node_id!r} is absent from the circuit.",
                    path="requirements.required_node_ids",
                )
            )

    for component_id in requirements.required_component_ids:
        if component_id not in component_ids:
            errors.append(
                RequirementFinding(
                    code="REQUIRED_COMPONENT_NOT_FOUND",
                    message=f"Required component {component_id!r} is absent from the circuit.",
                    path="requirements.required_component_ids",
                )
            )

    for index, criterion in enumerate(requirements.acceptance_criteria):
        available_ids = node_ids if criterion.quantity == "node_voltage_v" else component_ids
        if criterion.target_id not in available_ids:
            errors.append(
                RequirementFinding(
                    code="ACCEPTANCE_TARGET_NOT_FOUND",
                    message=(
                        f"Acceptance target {criterion.target_id!r} does not exist "
                        "for the selected measurement quantity."
                    ),
                    path=f"requirements.acceptance_criteria[{index}].target_id",
                )
            )

    if not requirements.acceptance_criteria:
        warnings.append(
            RequirementFinding(
                code="NO_ACCEPTANCE_CRITERIA",
                message=(
                    "No measurable acceptance criteria were supplied. Analysis can run, "
                    "but the design cannot be assessed against stated limits."
                ),
                path="requirements.acceptance_criteria",
            )
        )

    if errors:
        readiness = RequirementsReadiness.INVALID
    elif missing:
        readiness = RequirementsReadiness.INCOMPLETE
    else:
        readiness = RequirementsReadiness.READY

    return RequirementsAssessment(
        readiness=readiness,
        missing_fields=tuple(missing),
        errors=tuple(errors),
        warnings=tuple(warnings),
    )
