from __future__ import annotations

import asyncio

import pytest
from tests.fakes.circuit_engine import FakeCircuitEngine

from ogwusearch_ai.application.container import build_container
from ogwusearch_ai.application.services.circuit_engine_operations import CircuitEngineOperations
from ogwusearch_ai.application.workflows.circuit_design import (
    CircuitDesignWorkflow,
    CircuitWorkflowStatus,
)
from ogwusearch_ai.contracts.circuit import (
    CircuitDefinition,
    CircuitValidationResult,
    LinearDcSolverFailure,
    LinearDcSolverSuccess,
)
from ogwusearch_ai.domain.circuits.specification import CircuitSpecification
from ogwusearch_ai.domain.errors import IntegrationNotConfigured
from ogwusearch_ai.domain.requirements.models import (
    CircuitRequirements,
    MeasurementRequirement,
)

CIRCUIT_PAYLOAD = {
    "id": "dc-source-resistor-load",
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
VALIDATION = CircuitValidationResult(valid=True, errors=(), warnings=(), issues=())
INVALID_VALIDATION = CircuitValidationResult(
    valid=False,
    errors=(
        {
            "code": "UNKNOWN_TERMINAL_NODE",
            "severity": "ERROR",
            "message": "A terminal references an unknown node.",
            "path": "components.0.terminals.positive",
        },
    ),
    warnings=(),
    issues=(
        {
            "code": "UNKNOWN_TERMINAL_NODE",
            "severity": "ERROR",
            "message": "A terminal references an unknown node.",
            "path": "components.0.terminals.positive",
        },
    ),
)
SOLVER_SUCCESS = LinearDcSolverSuccess.model_validate(
    {
        "success": True,
        "errors": [],
        "analysis": {
            "referenceNodeId": "gnd",
            "nodeVoltages": {"gnd": 0, "supply": 12},
            "branchResults": {
                "R1": {"voltageVolts": 12, "currentAmps": 0.012, "powerWatts": 0.144},
                "V1": {"voltageVolts": 12, "currentAmps": -0.012, "powerWatts": -0.144},
            },
        },
    }
)
SOLVER_FAILURE = LinearDcSolverFailure.model_validate(
    {
        "success": False,
        "errors": [
            {
                "code": "UNSUPPORTED_COMPONENT",
                "message": "The component is unsupported by the linear DC solver.",
                "path": "components.0.kind",
            }
        ],
    }
)


def make_spec(
    *,
    requirements: CircuitRequirements | None = None,
    revision: int = 2,
) -> CircuitSpecification:
    selected = requirements or CircuitRequirements(
        objective="Check a 12 V source and 1 kΩ resistor",
        analysis_type="linear_dc",
        reference_node_id="gnd",
        acceptance_criteria=(
            MeasurementRequirement(
                quantity="node_voltage_v", target_id="supply", expected=12, tolerance=0.001
            ),
            MeasurementRequirement(
                quantity="branch_current_a", target_id="R1", expected=0.012, tolerance=0.000001
            ),
        ),
    )
    return CircuitSpecification(
        specification_id="spec-live-reference",
        circuit=CircuitDefinition.model_validate(CIRCUIT_PAYLOAD),
        requirements=selected,
        revision=revision,
    )


def make_workflow(
    validation: CircuitValidationResult = VALIDATION,
    solver: LinearDcSolverSuccess | LinearDcSolverFailure = SOLVER_SUCCESS,
) -> tuple[CircuitDesignWorkflow, FakeCircuitEngine]:
    engine = FakeCircuitEngine(validation, solver)
    return CircuitDesignWorkflow(CircuitEngineOperations(engine)), engine


def test_workflow_stops_when_requirements_are_incomplete() -> None:
    workflow, engine = make_workflow()
    spec = make_spec(requirements=CircuitRequirements())

    result = asyncio.run(workflow.execute(spec))

    assert result.status is CircuitWorkflowStatus.REQUIREMENTS_INCOMPLETE
    assert result.requirements.missing_fields
    assert engine.validated == []
    assert engine.solved == []


def test_workflow_stops_when_requirements_are_invalid() -> None:
    workflow, engine = make_workflow()
    requirements = CircuitRequirements(
        objective="Validate target reference",
        analysis_type="linear_dc",
        reference_node_id="missing",
    )

    result = asyncio.run(workflow.execute(make_spec(requirements=requirements)))

    assert result.status is CircuitWorkflowStatus.REQUIREMENTS_INVALID
    assert result.topology_validation is None
    assert engine.validated == []


def test_workflow_stops_when_analysis_type_is_unsupported() -> None:
    workflow, engine = make_workflow()
    requirements = CircuitRequirements(
        objective="Transient response required",
        analysis_type="transient",
        reference_node_id="gnd",
    )

    result = asyncio.run(workflow.execute(make_spec(requirements=requirements)))

    assert result.status is CircuitWorkflowStatus.REQUIREMENTS_INVALID
    assert result.requirements.errors[0].code == "UNSUPPORTED_ANALYSIS_TYPE"
    assert engine.validated == []


def test_topology_validation_failure_prevents_solver_execution() -> None:
    workflow, engine = make_workflow(validation=INVALID_VALIDATION)

    result = asyncio.run(workflow.execute(make_spec()))

    assert result.status is CircuitWorkflowStatus.TOPOLOGY_INVALID
    assert result.topology_validation is INVALID_VALIDATION
    assert engine.validated
    assert engine.solved == []


def test_solver_failure_is_preserved_without_acceptance() -> None:
    workflow, engine = make_workflow(solver=SOLVER_FAILURE)

    result = asyncio.run(workflow.execute(make_spec()))

    assert result.status is CircuitWorkflowStatus.ANALYSIS_FAILED
    assert isinstance(result.analysis, LinearDcSolverFailure)
    assert result.analysis.errors[0].code == "UNSUPPORTED_COMPONENT"
    assert result.acceptance is None
    assert engine.validated and engine.solved


def test_all_criteria_met_yields_engineer_review_not_auto_approval() -> None:
    workflow, _engine = make_workflow()

    result = asyncio.run(workflow.execute(make_spec(revision=7)))

    assert result.status is CircuitWorkflowStatus.READY_FOR_ENGINEER_REVIEW
    assert result.revision == 7
    assert result.acceptance is not None
    assert result.acceptance.all_criteria_met is True
    assert result.requires_human_review is True
    assert result.engineering_approval_granted is False
    assert [event.sequence for event in result.events] == [1, 2, 3, 4]


def test_failed_acceptance_criterion_yields_requirements_not_met() -> None:
    workflow, _engine = make_workflow()
    requirements = CircuitRequirements(
        objective="The resistor current must not exceed 10 mA",
        analysis_type="linear_dc",
        reference_node_id="gnd",
        acceptance_criteria=(
            MeasurementRequirement(
                quantity="branch_current_a", target_id="R1", maximum=0.01
            ),
        ),
    )

    result = asyncio.run(workflow.execute(make_spec(requirements=requirements)))

    assert result.status is CircuitWorkflowStatus.REQUIREMENTS_NOT_MET
    assert result.acceptance is not None
    assert result.acceptance.all_criteria_met is False


def test_no_acceptance_criteria_allows_analysis_but_requires_review() -> None:
    workflow, _engine = make_workflow()
    requirements = CircuitRequirements(
        objective="Obtain a DC operating point",
        analysis_type="linear_dc",
        reference_node_id="gnd",
    )

    result = asyncio.run(workflow.execute(make_spec(requirements=requirements)))

    assert result.status is CircuitWorkflowStatus.ANALYSIS_COMPLETE_REVIEW_REQUIRED
    assert result.acceptance is not None
    assert result.acceptance.status.value == "not_provided"


def test_workflow_propagates_unconfigured_engine_failure() -> None:
    workflow = build_container().circuit_design_workflow

    with pytest.raises(IntegrationNotConfigured):
        asyncio.run(workflow.execute(make_spec()))
