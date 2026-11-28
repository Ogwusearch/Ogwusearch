import pytest
from pydantic import ValidationError

from ogwusearch_ai.contracts.circuit import (
    CircuitDefinition,
    CircuitValidationResult,
    LinearDcSolverFailure,
    LinearDcSolverSuccess,
    linear_dc_solver_result_adapter,
)
from ogwusearch_ai.contracts.engineering_types import (
    CalculationInput,
    CalculationOutput,
    CalculationResult,
)

CIRCUIT_JSON = {
    "id": "circuit-contract-fixture",
    "name": "Contract fixture only",
    "nodes": [
        {"id": "n1", "name": "Positive"},
        {"id": "0", "name": "Reference", "isReference": True},
    ],
    "components": [
        {
            "id": "R1",
            "kind": "resistor",
            "terminals": {"positive": "n1", "negative": "0"},
            "parameters": {"resistanceOhms": 1000},
        }
    ],
}


def test_circuit_definition_accepts_typescript_camel_case_shape() -> None:
    circuit = CircuitDefinition.model_validate(CIRCUIT_JSON)

    dumped = circuit.model_dump(mode="json", by_alias=True, exclude_unset=True)
    assert dumped == CIRCUIT_JSON
    assert circuit.nodes[1].is_reference is True


def test_circuit_definition_rejects_unknown_fields() -> None:
    invalid = {**CIRCUIT_JSON, "undocumentedProperty": "not part of source contract"}

    with pytest.raises(ValidationError):
        CircuitDefinition.model_validate(invalid)


def test_circuit_parameter_values_reject_arrays_and_objects() -> None:
    invalid = {
        **CIRCUIT_JSON,
        "components": [
            {
                **CIRCUIT_JSON["components"][0],
                "parameters": {"resistanceOhms": {"value": 1000}},
            }
        ],
    }

    with pytest.raises(ValidationError):
        CircuitDefinition.model_validate(invalid)


def test_circuit_validation_result_preserves_typed_issue_fields() -> None:
    result = CircuitValidationResult.model_validate(
        {
            "valid": False,
            "errors": [
                {
                    "code": "UNKNOWN_TERMINAL_NODE",
                    "severity": "ERROR",
                    "message": 'Terminal "positive" references unknown node "missing".',
                    "path": "components.0.terminals.positive",
                }
            ],
            "warnings": [],
            "issues": [
                {
                    "code": "UNKNOWN_TERMINAL_NODE",
                    "severity": "ERROR",
                    "message": 'Terminal "positive" references unknown node "missing".',
                    "path": "components.0.terminals.positive",
                }
            ],
        }
    )

    assert result.valid is False
    assert result.errors[0].code == "UNKNOWN_TERMINAL_NODE"
    assert result.errors[0].path == "components.0.terminals.positive"


def test_solver_success_uses_discriminated_success_contract() -> None:
    payload = {
        "success": True,
        "errors": [],
        "analysis": {
            "referenceNodeId": "0",
            "nodeVoltages": {"0": 0, "n1": 5.0},
            "branchResults": {
                "R1": {
                    "voltageVolts": 5.0,
                    "currentAmps": 0.005,
                    "powerWatts": 0.025,
                }
            },
        },
    }

    result = linear_dc_solver_result_adapter.validate_python(payload)

    assert isinstance(result, LinearDcSolverSuccess)
    assert result.analysis.node_voltages["n1"] == 5.0
    assert result.analysis.branch_results["R1"].current_amps == 0.005
    assert result.model_dump(mode="json", by_alias=True, exclude_unset=True) == payload


@pytest.mark.parametrize("non_finite", [float("nan"), float("inf"), float("-inf")])
@pytest.mark.parametrize(
    "location",
    ["node_voltage", "branch_voltage", "branch_current", "branch_power"],
)
def test_solver_success_rejects_non_finite_numeric_results(
    non_finite: float,
    location: str,
) -> None:
    payload = {
        "success": True,
        "errors": [],
        "analysis": {
            "referenceNodeId": "0",
            "nodeVoltages": {"0": 0, "n1": 5.0},
            "branchResults": {
                "R1": {
                    "voltageVolts": 5.0,
                    "currentAmps": 0.005,
                    "powerWatts": 0.025,
                }
            },
        },
    }

    if location == "node_voltage":
        payload["analysis"]["nodeVoltages"]["n1"] = non_finite
    else:
        field = {
            "branch_voltage": "voltageVolts",
            "branch_current": "currentAmps",
            "branch_power": "powerWatts",
        }[location]
        payload["analysis"]["branchResults"]["R1"][field] = non_finite

    with pytest.raises(ValidationError):
        linear_dc_solver_result_adapter.validate_python(payload)


def test_solver_failure_preserves_machine_code_message_and_path() -> None:
    payload = {
        "success": False,
        "errors": [
            {
                "code": "UNSUPPORTED_COMPONENT",
                "message": 'Component "Q1" of kind "bjt" is not supported by the linear DC solver.',
                "path": "components.0.kind",
            }
        ],
    }

    result = linear_dc_solver_result_adapter.validate_python(payload)

    assert isinstance(result, LinearDcSolverFailure)
    assert result.errors[0].code == "UNSUPPORTED_COMPONENT"
    assert result.errors[0].path == "components.0.kind"


def test_calculation_result_preserves_status_diagnostics_trace_and_metadata() -> None:
    payload = {
        "status": "WARNING",
        "valid": True,
        "value": {"ratedPowerWatts": 120.0},
        "errors": [],
        "warnings": [
            {
                "code": "DESIGN_MARGIN_LOW",
                "severity": "WARNING",
                "message": "Review the design margin.",
            }
        ],
        "assumptions": [
            {
                "code": "AMBIENT_TEMPERATURE",
                "name": "Ambient temperature",
                "value": 30,
                "unit": "degC",
                "source": "User input",
            }
        ],
        "trace": {
            "steps": [
                {
                    "id": "STEP_1",
                    "name": "Input normalization",
                    "sequence": 1,
                    "inputs": {"voltage": 12, "current": 10},
                    "outputs": {"power": 120},
                }
            ]
        },
        "metadata": {
            "module": "@ogwusearch/example-engine",
            "version": "0.1.0",
            "projectId": "project-1",
            "tags": ["fixture"],
        },
    }

    result = CalculationResult.model_validate(payload)

    assert result.status == "WARNING"
    assert result.valid is True
    assert result.warnings[0].severity == "WARNING"
    assert result.assumptions[0].unit == "degC"
    assert result.trace.steps[0].sequence == 1
    assert result.metadata.project_id == "project-1"
    assert result.model_dump(mode="json", by_alias=True, exclude_unset=True) == payload


def test_generic_calculation_input_keeps_domain_specific_fields_out_of_base_contract() -> None:
    model = CalculationInput.model_validate({"metadata": {"caller": "fixture"}})
    assert model.model_dump(mode="json", by_alias=True, exclude_unset=True) == {
        "metadata": {"caller": "fixture"}
    }

    with pytest.raises(ValidationError):
        CalculationInput.model_validate({"dailyEnergyWh": 5000})


def test_calculation_output_base_is_intentionally_empty() -> None:
    assert CalculationOutput.model_validate({}).model_dump() == {}
    with pytest.raises(ValidationError):
        CalculationOutput.model_validate({"domainValue": 123})
