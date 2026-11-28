"""Compare TypeScript solver measurements with explicit circuit requirements.

This module only evaluates inequalities/tolerances. It does not calculate circuit
voltages, currents, powers, or any other engineering quantity.
"""

from __future__ import annotations

from enum import StrEnum

from pydantic import StrictFloat, StrictInt, StrictStr

from ogwusearch_ai.contracts.circuit import LinearDcAnalysis
from ogwusearch_ai.contracts.engineering_types import EngineeringContractModel
from ogwusearch_ai.domain.circuits.specification import CircuitSpecification


class CriterionStatus(StrEnum):
    MET = "met"
    NOT_MET = "not_met"
    UNAVAILABLE = "unavailable"


class AcceptanceAssessmentStatus(StrEnum):
    MET = "met"
    NOT_MET = "not_met"
    UNAVAILABLE = "unavailable"
    NOT_PROVIDED = "not_provided"


class CriterionEvaluation(EngineeringContractModel):
    quantity: StrictStr
    target_id: StrictStr
    status: CriterionStatus
    actual: StrictFloat | StrictInt | None = None
    message: StrictStr


class AcceptanceAssessment(EngineeringContractModel):
    status: AcceptanceAssessmentStatus
    evaluations: tuple[CriterionEvaluation, ...] = ()

    @property
    def all_criteria_met(self) -> bool | None:
        if self.status is AcceptanceAssessmentStatus.MET:
            return True
        if self.status is AcceptanceAssessmentStatus.NOT_MET:
            return False
        return None


def _measurement_value(
    analysis: LinearDcAnalysis,
    quantity: str,
    target_id: str,
) -> float | int | None:
    if quantity == "node_voltage_v":
        return analysis.node_voltages.get(target_id)

    branch = analysis.branch_results.get(target_id)
    if branch is None:
        return None
    if quantity == "branch_voltage_v":
        return branch.voltage_volts
    if quantity == "branch_current_a":
        return branch.current_amps
    if quantity == "branch_power_w":
        return branch.power_watts
    return None


def evaluate_acceptance(
    specification: CircuitSpecification,
    analysis: LinearDcAnalysis,
) -> AcceptanceAssessment:
    """Evaluate all configured criteria against the authoritative solver output."""

    criteria = specification.requirements.acceptance_criteria
    if not criteria:
        return AcceptanceAssessment(status=AcceptanceAssessmentStatus.NOT_PROVIDED)

    evaluations: list[CriterionEvaluation] = []
    for criterion in criteria:
        actual = _measurement_value(analysis, criterion.quantity, criterion.target_id)
        if actual is None:
            evaluations.append(
                CriterionEvaluation(
                    quantity=criterion.quantity,
                    target_id=criterion.target_id,
                    status=CriterionStatus.UNAVAILABLE,
                    message="The solver response did not contain the required measurement.",
                )
            )
            continue

        checks: list[bool] = []
        if criterion.expected is not None:
            tolerance = criterion.tolerance if criterion.tolerance is not None else 0
            checks.append(abs(float(actual) - float(criterion.expected)) <= float(tolerance))
        if criterion.minimum is not None:
            checks.append(float(actual) >= float(criterion.minimum))
        if criterion.maximum is not None:
            checks.append(float(actual) <= float(criterion.maximum))

        met = all(checks)
        evaluations.append(
            CriterionEvaluation(
                quantity=criterion.quantity,
                target_id=criterion.target_id,
                status=CriterionStatus.MET if met else CriterionStatus.NOT_MET,
                actual=actual,
                message=(
                    "Measured value satisfies the acceptance criterion."
                    if met
                    else "Measured value is outside the acceptance criterion."
                ),
            )
        )

    statuses = {evaluation.status for evaluation in evaluations}
    if CriterionStatus.NOT_MET in statuses:
        overall = AcceptanceAssessmentStatus.NOT_MET
    elif CriterionStatus.UNAVAILABLE in statuses:
        overall = AcceptanceAssessmentStatus.UNAVAILABLE
    else:
        overall = AcceptanceAssessmentStatus.MET

    return AcceptanceAssessment(status=overall, evaluations=tuple(evaluations))
