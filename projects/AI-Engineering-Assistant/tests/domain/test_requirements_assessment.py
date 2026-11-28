from __future__ import annotations

import pytest
from pydantic import ValidationError

from ogwusearch_ai.contracts.circuit import CircuitDefinition
from ogwusearch_ai.domain.circuits.specification import CircuitSpecification
from ogwusearch_ai.domain.requirements.assessment import (
    RequirementsReadiness,
    assess_requirements,
)
from ogwusearch_ai.domain.requirements.models import (
    CircuitRequirements,
    MeasurementRequirement,
)

CIRCUIT_PAYLOAD = {
    "id": "dc-reference-circuit",
    "nodes": [
        {"id": "gnd", "isReference": True},
        {"id": "supply"},
    ],
    "components": [
        {
            "id": "R1",
            "kind": "resistor",
            "terminals": {"positive": "supply", "negative": "gnd"},
            "parameters": {"resistanceOhms": 1000},
        },
        {
            "id": "V1",
            "kind": "voltage-source",
            "terminals": {"positive": "supply", "negative": "gnd"},
            "parameters": {"voltageVolts": 12},
        },
    ],
}


def make_spec(requirements: CircuitRequirements) -> CircuitSpecification:
    return CircuitSpecification(
        specification_id="spec-001",
        revision=3,
        circuit=CircuitDefinition.model_validate(CIRCUIT_PAYLOAD),
        requirements=requirements,
    )


def complete_requirements(**overrides: object) -> CircuitRequirements:
    data: dict[str, object] = {
        "objective": "Verify the DC operating point of the source-resistor circuit",
        "analysis_type": "linear_dc",
        "reference_node_id": "gnd",
        "required_node_ids": ("supply",),
        "required_component_ids": ("R1", "V1"),
        "acceptance_criteria": (
            MeasurementRequirement(
                quantity="node_voltage_v", target_id="supply", expected=12, tolerance=0.001
            ),
            MeasurementRequirement(
                quantity="branch_current_a", target_id="R1", expected=0.012, tolerance=0.000001
            ),
            MeasurementRequirement(
                quantity="branch_power_w", target_id="R1", maximum=0.15
            ),
        ),
    }
    data.update(overrides)
    return CircuitRequirements.model_validate(data)


def test_complete_requirements_are_ready() -> None:
    result = assess_requirements(make_spec(complete_requirements()))

    assert result.readiness is RequirementsReadiness.READY
    assert result.can_proceed is True
    assert result.errors == ()


def test_missing_objective_analysis_and_reference_requirements_need_clarification() -> None:
    result = assess_requirements(make_spec(CircuitRequirements()))

    assert result.readiness is RequirementsReadiness.INCOMPLETE
    assert result.missing_fields == (
        "requirements.objective",
        "requirements.analysis_type",
        "requirements.reference_node_id",
    )


def test_unsupported_analysis_type_is_invalid_not_silently_substituted() -> None:
    requirements = complete_requirements(analysis_type="transient")

    result = assess_requirements(make_spec(requirements))

    assert result.readiness is RequirementsReadiness.INVALID
    assert result.errors[0].code == "UNSUPPORTED_ANALYSIS_TYPE"


def test_reference_node_must_exist() -> None:
    result = assess_requirements(
        make_spec(complete_requirements(reference_node_id="missing-node"))
    )

    assert result.readiness is RequirementsReadiness.INVALID
    assert result.errors[0].code == "REFERENCE_NODE_NOT_FOUND"


def test_reference_node_must_be_marked_as_reference() -> None:
    result = assess_requirements(
        make_spec(complete_requirements(reference_node_id="supply"))
    )

    assert result.readiness is RequirementsReadiness.INVALID
    assert result.errors[0].code == "REFERENCE_NODE_NOT_MARKED"


def test_missing_required_nodes_and_components_are_reported() -> None:
    requirements = complete_requirements(
        required_node_ids=("not-in-circuit",),
        required_component_ids=("Q99",),
    )

    result = assess_requirements(make_spec(requirements))

    assert result.readiness is RequirementsReadiness.INVALID
    assert {finding.code for finding in result.errors} == {
        "REQUIRED_NODE_NOT_FOUND",
        "REQUIRED_COMPONENT_NOT_FOUND",
    }


def test_acceptance_criteria_must_reference_existing_nodes_or_components() -> None:
    requirements = complete_requirements(
        acceptance_criteria=(
            MeasurementRequirement(
                quantity="node_voltage_v", target_id="ghost", minimum=0
            ),
        )
    )

    result = assess_requirements(make_spec(requirements))

    assert result.readiness is RequirementsReadiness.INVALID
    assert result.errors[0].code == "ACCEPTANCE_TARGET_NOT_FOUND"


def test_no_acceptance_criteria_is_a_warning_not_a_blocker() -> None:
    requirements = complete_requirements(acceptance_criteria=())

    result = assess_requirements(make_spec(requirements))

    assert result.readiness is RequirementsReadiness.READY
    assert result.can_proceed is True
    assert result.warnings[0].code == "NO_ACCEPTANCE_CRITERIA"


def test_conflicting_measurement_bounds_are_rejected_at_contract_boundary() -> None:
    with pytest.raises(ValidationError, match="minimum cannot exceed maximum"):
        MeasurementRequirement(
            quantity="branch_current_a",
            target_id="R1",
            minimum=0.02,
            maximum=0.01,
        )


def test_expected_value_outside_declared_bounds_is_rejected() -> None:
    with pytest.raises(ValidationError, match="expected value is above the maximum"):
        MeasurementRequirement(
            quantity="node_voltage_v",
            target_id="supply",
            expected=15,
            maximum=12,
        )


def test_duplicate_acceptance_criterion_is_rejected() -> None:
    criterion = MeasurementRequirement(
        quantity="branch_current_a", target_id="R1", minimum=0
    )
    with pytest.raises(ValidationError, match="at most one criterion"):
        CircuitRequirements(
            objective="test",
            analysis_type="linear_dc",
            reference_node_id="gnd",
            acceptance_criteria=(criterion, criterion),
        )
