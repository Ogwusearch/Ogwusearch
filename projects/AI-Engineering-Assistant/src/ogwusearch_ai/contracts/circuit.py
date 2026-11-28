"""Pydantic wire contracts matching packages/circuit-engine public interfaces."""

from __future__ import annotations

from typing import Annotated, Any, Literal, cast

from pydantic import (
    Field,
    StrictBool,
    StrictFloat,
    StrictInt,
    StrictStr,
    TypeAdapter,
)

from ogwusearch_ai.contracts.engineering_types import EngineeringContractModel, EngineeringIssue

type CircuitComponentKind = Literal[
    "resistor",
    "capacitor",
    "inductor",
    "diode",
    "bjt",
    "mosfet",
    "op-amp",
    "transformer",
    "voltage-source",
    "current-source",
    "switch",
]

type CircuitParameterValue = StrictInt | StrictFloat | StrictStr | StrictBool


class CircuitNode(EngineeringContractModel):
    id: StrictStr
    name: StrictStr | None = None
    is_reference: StrictBool | None = Field(default=None, alias="isReference")


class CircuitComponent(EngineeringContractModel):
    id: StrictStr
    # The HTTP API passes unknown string kinds through to validateCircuit so the
    # authoritative TypeScript validator can return UNSUPPORTED_COMPONENT_KIND.
    kind: StrictStr
    terminals: dict[StrictStr, StrictStr]
    parameters: dict[StrictStr, CircuitParameterValue]


class CircuitDefinition(EngineeringContractModel):
    id: StrictStr
    name: StrictStr | None = None
    nodes: tuple[CircuitNode, ...]
    components: tuple[CircuitComponent, ...]


type CircuitValidationIssueCode = Literal[
    "INVALID_CIRCUIT_ID",
    "INVALID_NODE_ID",
    "DUPLICATE_NODE_ID",
    "INVALID_COMPONENT_ID",
    "DUPLICATE_COMPONENT_ID",
    "UNSUPPORTED_COMPONENT_KIND",
    "MISSING_TERMINALS",
    "INVALID_TERMINAL_NAME",
    "INVALID_TERMINAL_NODE_ID",
    "UNKNOWN_TERMINAL_NODE",
]


class CircuitValidationIssue(EngineeringContractModel):
    code: CircuitValidationIssueCode
    severity: Literal["ERROR"]
    message: StrictStr
    path: StrictStr


class CircuitValidationResult(EngineeringContractModel):
    valid: StrictBool
    errors: tuple[CircuitValidationIssue, ...]
    warnings: tuple[EngineeringIssue, ...]
    issues: tuple[CircuitValidationIssue, ...]


type LinearDcSolverErrorCode = Literal[
    "INVALID_CIRCUIT",
    "REFERENCE_NODE_COUNT",
    "UNSUPPORTED_COMPONENT",
    "INVALID_COMPONENT_PARAMETER",
    "SINGULAR_SYSTEM",
    "NON_FINITE_RESULT",
]


class LinearDcSolverError(EngineeringContractModel):
    code: LinearDcSolverErrorCode
    message: StrictStr
    path: StrictStr | None = None


class CircuitBranchResult(EngineeringContractModel):
    voltage_volts: StrictFloat | StrictInt = Field(alias="voltageVolts")
    current_amps: StrictFloat | StrictInt = Field(alias="currentAmps")
    power_watts: StrictFloat | StrictInt = Field(alias="powerWatts")


class LinearDcAnalysis(EngineeringContractModel):
    reference_node_id: StrictStr = Field(alias="referenceNodeId")
    node_voltages: dict[StrictStr, StrictFloat | StrictInt] = Field(alias="nodeVoltages")
    branch_results: dict[StrictStr, CircuitBranchResult] = Field(alias="branchResults")


class LinearDcSolverSuccess(EngineeringContractModel):
    success: Literal[True]
    analysis: LinearDcAnalysis
    errors: tuple[()] = ()


class LinearDcSolverFailure(EngineeringContractModel):
    success: Literal[False]
    errors: tuple[LinearDcSolverError, ...]


type LinearDcSolverResult = Annotated[
    LinearDcSolverSuccess | LinearDcSolverFailure,
    Field(discriminator="success"),
]

linear_dc_solver_result_adapter: TypeAdapter[LinearDcSolverResult] = TypeAdapter(
    cast(Any, LinearDcSolverResult)
)
