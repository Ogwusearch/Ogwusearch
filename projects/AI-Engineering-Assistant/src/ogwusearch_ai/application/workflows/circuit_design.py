"""Controlled deterministic circuit workflow (requirements -> validate -> solve -> assess)."""

from __future__ import annotations

from enum import StrEnum

from pydantic import StrictInt, StrictStr

from ogwusearch_ai.application.services.circuit_engine_operations import CircuitEngineOperations
from ogwusearch_ai.contracts.circuit import (
    CircuitValidationResult,
    LinearDcSolverFailure,
    LinearDcSolverSuccess,
)
from ogwusearch_ai.contracts.engineering_types import EngineeringContractModel
from ogwusearch_ai.domain.circuits.acceptance import (
    AcceptanceAssessment,
    AcceptanceAssessmentStatus,
    evaluate_acceptance,
)
from ogwusearch_ai.domain.circuits.specification import CircuitSpecification
from ogwusearch_ai.domain.requirements.assessment import (
    RequirementsAssessment,
    RequirementsReadiness,
    assess_requirements,
)


class CircuitWorkflowStatus(StrEnum):
    REQUIREMENTS_INCOMPLETE = "requirements_incomplete"
    REQUIREMENTS_INVALID = "requirements_invalid"
    TOPOLOGY_INVALID = "topology_invalid"
    ANALYSIS_FAILED = "analysis_failed"
    REQUIREMENTS_NOT_MET = "requirements_not_met"
    ANALYSIS_COMPLETE_REVIEW_REQUIRED = "analysis_complete_review_required"
    READY_FOR_ENGINEER_REVIEW = "ready_for_engineer_review"


class WorkflowEvent(EngineeringContractModel):
    sequence: StrictInt
    step: StrictStr
    outcome: StrictStr
    detail: StrictStr


class CircuitWorkflowResult(EngineeringContractModel):
    specification_id: StrictStr
    circuit_id: StrictStr
    revision: StrictInt
    status: CircuitWorkflowStatus
    requirements: RequirementsAssessment
    topology_validation: CircuitValidationResult | None = None
    analysis: LinearDcSolverSuccess | LinearDcSolverFailure | None = None
    acceptance: AcceptanceAssessment | None = None
    events: tuple[WorkflowEvent, ...]
    requires_human_review: bool = True
    engineering_approval_granted: bool = False


class CircuitDesignWorkflow:
    """Runs only the current deterministic linear-DC vertical slice.

    Structural topology validation and numeric DC solving are delegated to the
    injected CircuitEngineOperations port (the TypeScript engine in production).
    Transport/configuration failures propagate to the caller; they are never
    converted into successful workflow outcomes.
    """

    def __init__(self, operations: CircuitEngineOperations) -> None:
        self._operations = operations

    async def execute(self, specification: CircuitSpecification) -> CircuitWorkflowResult:
        events: list[WorkflowEvent] = []

        def record(step: str, outcome: str, detail: str) -> None:
            events.append(
                WorkflowEvent(
                    sequence=len(events) + 1,
                    step=step,
                    outcome=outcome,
                    detail=detail,
                )
            )

        requirements = assess_requirements(specification)
        if requirements.readiness is RequirementsReadiness.INVALID:
            record(
                "requirements",
                "blocked",
                "Requirement references or analysis scope are invalid.",
            )
            status = CircuitWorkflowStatus.REQUIREMENTS_INVALID
            return self._result(specification, status, requirements, events)
        if requirements.readiness is RequirementsReadiness.INCOMPLETE:
            record("requirements", "needs_clarification", "Required design intent is missing.")
            status = CircuitWorkflowStatus.REQUIREMENTS_INCOMPLETE
            return self._result(specification, status, requirements, events)

        record("requirements", "ready", "Required design intent and references are complete.")
        topology = await self._operations.validate(specification.circuit)
        if not topology.valid:
            record(
                "topology_validation",
                "failed",
                "TypeScript circuit-engine rejected the topology.",
            )
            return self._result(
                specification,
                CircuitWorkflowStatus.TOPOLOGY_INVALID,
                requirements,
                events,
                topology_validation=topology,
            )

        record("topology_validation", "passed", "TypeScript circuit-engine accepted the topology.")
        analysis = await self._operations.solve_linear_dc(specification.circuit)
        if isinstance(analysis, LinearDcSolverFailure):
            record(
                "linear_dc_analysis",
                "failed",
                "TypeScript linear DC solver returned a failure.",
            )
            return self._result(
                specification,
                CircuitWorkflowStatus.ANALYSIS_FAILED,
                requirements,
                events,
                topology_validation=topology,
                analysis=analysis,
            )

        record(
            "linear_dc_analysis",
            "succeeded",
            "TypeScript linear DC solver returned an analysis.",
        )
        acceptance = evaluate_acceptance(specification, analysis.analysis)
        if acceptance.status is AcceptanceAssessmentStatus.MET:
            record("acceptance", "met", "All supplied acceptance criteria were satisfied.")
            status = CircuitWorkflowStatus.READY_FOR_ENGINEER_REVIEW
        elif acceptance.status is AcceptanceAssessmentStatus.NOT_MET:
            record("acceptance", "not_met", "One or more acceptance criteria were not satisfied.")
            status = CircuitWorkflowStatus.REQUIREMENTS_NOT_MET
        else:
            record(
                "acceptance",
                "review_required",
                "Acceptance criteria were absent or one or more measurements were unavailable.",
            )
            status = CircuitWorkflowStatus.ANALYSIS_COMPLETE_REVIEW_REQUIRED

        return self._result(
            specification,
            status,
            requirements,
            events,
            topology_validation=topology,
            analysis=analysis,
            acceptance=acceptance,
        )

    @staticmethod
    def _result(
        specification: CircuitSpecification,
        status: CircuitWorkflowStatus,
        requirements: RequirementsAssessment,
        events: list[WorkflowEvent],
        *,
        topology_validation: CircuitValidationResult | None = None,
        analysis: LinearDcSolverSuccess | LinearDcSolverFailure | None = None,
        acceptance: AcceptanceAssessment | None = None,
    ) -> CircuitWorkflowResult:
        return CircuitWorkflowResult(
            specification_id=specification.specification_id,
            circuit_id=specification.circuit.id,
            revision=specification.revision,
            status=status,
            requirements=requirements,
            topology_validation=topology_validation,
            analysis=analysis,
            acceptance=acceptance,
            events=tuple(events),
            requires_human_review=True,
            engineering_approval_granted=False,
        )
