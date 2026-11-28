"""Run a live Phase 2 workflow through HTTPX into the TypeScript circuit engine."""

from __future__ import annotations

import asyncio

from ogwusearch_ai.application.container import build_container
from ogwusearch_ai.application.workflows.circuit_design import CircuitWorkflowStatus
from ogwusearch_ai.config.settings import get_settings
from ogwusearch_ai.contracts.circuit import CircuitDefinition
from ogwusearch_ai.domain.circuits.specification import CircuitSpecification
from ogwusearch_ai.domain.requirements.models import (
    CircuitRequirements,
    MeasurementRequirement,
)
from ogwusearch_ai.infrastructure.ogwusearch.httpx_circuit_engine import (
    HttpxCircuitEngine,
    StaticBearerTokenProvider,
    create_engine_api_http_client,
)

REFERENCE_CIRCUIT = {
    "id": "phase2-live-12v-1kohm",
    "name": "12 V source with 1 kOhm resistor",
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


async def run() -> None:
    settings = get_settings()
    if settings.environment != "test":
        raise RuntimeError("The live workflow test requires OGWUSEARCH_ENVIRONMENT=test.")
    if settings.engineering_api_base_url is None or settings.engineering_api_token is None:
        raise RuntimeError("The live workflow test requires an explicit API URL and test token.")

    specification = CircuitSpecification(
        specification_id="phase2-live-reference-spec",
        revision=1,
        title="12 V DC source and 1 kOhm resistor reference",
        circuit=CircuitDefinition.model_validate(REFERENCE_CIRCUIT),
        requirements=CircuitRequirements(
            objective="Verify the 12 V DC operating point and resistor measurements.",
            analysis_type="linear_dc",
            reference_node_id="gnd",
            required_node_ids=("supply",),
            required_component_ids=("R1", "V1"),
            acceptance_criteria=(
                MeasurementRequirement(
                    quantity="node_voltage_v",
                    target_id="supply",
                    expected=12,
                    tolerance=0.001,
                ),
                MeasurementRequirement(
                    quantity="branch_current_a",
                    target_id="R1",
                    expected=0.012,
                    tolerance=0.000001,
                ),
                MeasurementRequirement(
                    quantity="branch_power_w",
                    target_id="R1",
                    maximum=0.15,
                ),
            ),
        ),
    )

    client = create_engine_api_http_client(settings)
    engine = HttpxCircuitEngine(
        client=client,
        token_provider=StaticBearerTokenProvider(settings.engineering_api_token),
    )
    workflow = build_container(circuit_engine=engine).circuit_design_workflow

    try:
        result = await workflow.execute(specification)
        if result.status is not CircuitWorkflowStatus.READY_FOR_ENGINEER_REVIEW:
            raise AssertionError(
                f"Phase 2 workflow did not reach engineer review: "
                f"status={result.status.value}, requirements={result.requirements!r}, "
                f"analysis={result.analysis!r}"
            )
        if result.analysis is None or not result.analysis.success:
            raise AssertionError(
                "The workflow did not return a successful TypeScript solver result."
            )
        if result.acceptance is None or not result.acceptance.all_criteria_met:
            raise AssertionError(
                "The TypeScript solver measurements did not meet all requirements."
            )

        analysis = result.analysis.analysis
        print("LIVE PHASE 2 CIRCUIT WORKFLOW PASSED")
        print(f"Workflow status: {result.status.value}")
        print(f"Requirements readiness: {result.requirements.readiness.value}")
        topology_valid = (
            result.topology_validation.valid
            if result.topology_validation is not None
            else False
        )
        print(f"Topology validation: {topology_valid}")
        print(f"Supply node voltage: {float(analysis.node_voltages['supply']):.6f} V")
        resistor = analysis.branch_results["R1"]
        print(f"R1 current: {float(resistor.current_amps):.6f} A")
        print(f"R1 power: {float(resistor.power_watts):.6f} W")
        print(f"Acceptance: {result.acceptance.status.value}")
        print(f"Workflow steps: {len(result.events)}")
        print(f"Human review required: {result.requires_human_review}")
        print(f"Engineering approval granted: {result.engineering_approval_granted}")
        print("Electrical formulas executed in Python: NO")
    finally:
        await client.aclose()


if __name__ == "__main__":
    asyncio.run(run())
