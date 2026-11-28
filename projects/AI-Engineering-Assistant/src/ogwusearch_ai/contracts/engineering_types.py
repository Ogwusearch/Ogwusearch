"""Pydantic representations of the inspected @ogwusearch/engineering-types contracts.

These models describe JSON-compatible wire representations. TypeScript's ``unknown``
fields are represented by Pydantic ``JsonValue`` because JSON is the REST/MCP transport
boundary; values that are not JSON-serializable must be normalized by the TypeScript
adapter before transport.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, JsonValue, StrictFloat, StrictInt, StrictStr

JSONValue = JsonValue
JSONObject = dict[str, JsonValue]
JSONNumber = StrictInt | StrictFloat


class EngineeringContractModel(BaseModel):
    """Shared strict settings for TypeScript-compatible wire models."""

    model_config = ConfigDict(
        extra="forbid",
        frozen=True,
        populate_by_name=True,
        allow_inf_nan=False,
    )


class CalculationInput(EngineeringContractModel):
    """Base input contract; concrete calculation fields belong to domain engines."""

    metadata: JSONObject | None = None


class CalculationOutput(EngineeringContractModel):
    """Empty TypeScript base interface; domain outputs define their own fields."""


class EngineeringMetadata(EngineeringContractModel):
    id: StrictStr | None = None
    module: StrictStr | None = None
    version: StrictStr | None = None
    project_id: StrictStr | None = Field(default=None, alias="projectId")
    audit_id: StrictStr | None = Field(default=None, alias="auditId")
    name: StrictStr | None = None
    tags: tuple[StrictStr, ...] | None = None
    extras: JSONObject | None = None


class EngineeringIssue(EngineeringContractModel):
    code: StrictStr
    severity: Literal["ERROR", "WARNING"]
    message: StrictStr
    path: StrictStr | None = None
    expected: JSONValue | None = None
    actual: JSONValue | None = None
    metadata: EngineeringMetadata | None = None


class EngineeringError(EngineeringIssue):
    severity: Literal["ERROR"]


class EngineeringWarning(EngineeringIssue):
    severity: Literal["WARNING"]


class CalculationTraceStep(EngineeringContractModel):
    id: StrictStr
    name: StrictStr
    description: StrictStr | None = None
    formula: StrictStr | None = None
    inputs: JSONObject | None = None
    outputs: JSONObject | None = None
    unit: StrictStr | None = None
    sequence: JSONNumber | None = None
    metadata: JSONObject | None = None


class CalculationTrace(EngineeringContractModel):
    steps: tuple[CalculationTraceStep, ...]


class EngineeringAssumption(EngineeringContractModel):
    code: StrictStr
    name: StrictStr
    value: JSONValue
    unit: StrictStr | None = None
    description: StrictStr | None = None
    source: StrictStr | None = None
    reference: StrictStr | None = None


class CalculationContext(EngineeringContractModel):
    calculation_id: StrictStr = Field(alias="calculationId")
    project_id: StrictStr | None = Field(default=None, alias="projectId")
    run_id: StrictStr | None = Field(default=None, alias="runId")
    started_at: StrictStr = Field(alias="startedAt")
    metadata: EngineeringMetadata | None = None
    options: JSONObject | None = None


class CalculationResult(EngineeringContractModel):
    """Generic JSON view of the TypeScript CalculationResult<TOutput> envelope."""

    status: Literal["SUCCESS", "WARNING", "ERROR"]
    valid: bool
    value: JSONValue | None = None
    errors: tuple[EngineeringError, ...]
    warnings: tuple[EngineeringWarning, ...]
    assumptions: tuple[EngineeringAssumption, ...]
    trace: CalculationTrace
    metadata: EngineeringMetadata
