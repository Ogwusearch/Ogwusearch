from __future__ import annotations

from ogwusearch_ai.contracts.circuit import (
    CircuitDefinition,
    LinearDcAnalysis,
)
from ogwusearch_ai.domain.circuits.acceptance import (
    AcceptanceAssessmentStatus,
    CriterionStatus,
    evaluate_acceptance,
)
from ogwusearch_ai.domain.circuits.specification import CircuitSpecification
from ogwusearch_ai.domain.requirements.models import (
    CircuitRequirements,
    MeasurementRequirement,
)

CIRCUIT = CircuitDefinition.model_validate(
    {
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
)
ANALYSIS = LinearDcAnalysis.model_validate(
    {
        "referenceNodeId": "gnd",
        "nodeVoltages": {"gnd": 0, "supply": 12},
        "branchResults": {
            "R1": {"voltageVolts": 12, "currentAmps": 0.012, "powerWatts": 0.144},
            "V1": {"voltageVolts": 12, "currentAmps": -0.012, "powerWatts": -0.144},
        },
    }
)


def make_spec(criteria: tuple[MeasurementRequirement, ...]) -> CircuitSpecification:
    return CircuitSpecification(
        specification_id="acceptance-spec",
        circuit=CIRCUIT,
        requirements=CircuitRequirements(
            objective="Check DC source and resistor measurements",
            analysis_type="linear_dc",
            reference_node_id="gnd",
            acceptance_criteria=criteria,
        ),
    )


def test_all_expected_and_range_criteria_can_be_met() -> None:
    spec = make_spec(
        (
            MeasurementRequirement(
                quantity="node_voltage_v", target_id="supply", expected=12, tolerance=0.001
            ),
            MeasurementRequirement(
                quantity="branch_current_a", target_id="R1", minimum=0.011, maximum=0.013
            ),
            MeasurementRequirement(
                quantity="branch_power_w", target_id="R1", maximum=0.15
            ),
        )
    )

    result = evaluate_acceptance(spec, ANALYSIS)

    assert result.status is AcceptanceAssessmentStatus.MET
    assert result.all_criteria_met is True
    assert all(item.status is CriterionStatus.MET for item in result.evaluations)


def test_out_of_range_measurement_fails_acceptance() -> None:
    spec = make_spec(
        (MeasurementRequirement(quantity="branch_current_a", target_id="R1", maximum=0.01),)
    )

    result = evaluate_acceptance(spec, ANALYSIS)

    assert result.status is AcceptanceAssessmentStatus.NOT_MET
    assert result.all_criteria_met is False
    assert result.evaluations[0].actual == 0.012


def test_unavailable_measurement_is_not_reported_as_pass() -> None:
    spec = make_spec(
        (MeasurementRequirement(quantity="branch_power_w", target_id="ABSENT", maximum=1),)
    )

    result = evaluate_acceptance(spec, ANALYSIS)

    assert result.status is AcceptanceAssessmentStatus.UNAVAILABLE
    assert result.all_criteria_met is None
    assert result.evaluations[0].status is CriterionStatus.UNAVAILABLE


def test_no_acceptance_criteria_means_not_provided() -> None:
    result = evaluate_acceptance(make_spec(()), ANALYSIS)

    assert result.status is AcceptanceAssessmentStatus.NOT_PROVIDED
    assert result.all_criteria_met is None
