"""Execute a real Python -> HTTPX -> TypeScript circuit-engine smoke test."""

from __future__ import annotations

import asyncio
import math

from ogwusearch_ai.application.container import build_container
from ogwusearch_ai.config.settings import get_settings
from ogwusearch_ai.contracts.circuit import CircuitDefinition
from ogwusearch_ai.infrastructure.ogwusearch.httpx_circuit_engine import (
    HttpxCircuitEngine,
    StaticBearerTokenProvider,
    create_engine_api_http_client,
)

REFERENCE_CIRCUIT = {
    "id": "live-httpx-reference-dc-circuit",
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


def require_close(name: str, actual: float, expected: float) -> None:
    if not math.isclose(actual, expected, rel_tol=1e-9, abs_tol=1e-12):
        raise AssertionError(f"{name}: expected {expected}, received {actual}")


async def run() -> None:
    settings = get_settings()
    if settings.environment != "test":
        raise RuntimeError("The live smoke test requires OGWUSEARCH_ENVIRONMENT=test.")
    if settings.engineering_api_base_url is None or settings.engineering_api_token is None:
        raise RuntimeError("The live smoke test requires an explicit API URL and test token.")

    circuit = CircuitDefinition.model_validate(REFERENCE_CIRCUIT)
    client = create_engine_api_http_client(settings)
    engine = HttpxCircuitEngine(
        client=client,
        token_provider=StaticBearerTokenProvider(settings.engineering_api_token),
    )
    operations = build_container(circuit_engine=engine).circuit_engine_operations

    try:
        validation = await operations.validate(circuit)
        if not validation.valid or validation.errors:
            raise AssertionError(
                f"TypeScript circuit validation failed: {validation.errors!r}"
            )

        result = await operations.solve_linear_dc(circuit)
        if not result.success:
            raise AssertionError(f"TypeScript DC solver failed: {result.errors!r}")

        analysis = result.analysis
        supply_voltage = float(analysis.node_voltages["supply"])
        resistor = analysis.branch_results["R1"]
        current = float(resistor.current_amps)
        power = float(resistor.power_watts)

        # Independent reference values: V/R = 12/1000 = 0.012 A;
        # P = V*I = 12*0.012 = 0.144 W. The TypeScript engine supplies outputs.
        require_close("supply voltage (V)", supply_voltage, 12.0)
        require_close("R1 current (A)", current, 0.012)
        require_close("R1 power (W)", power, 0.144)

        print("LIVE PYTHON -> HTTPX -> TYPESCRIPT CIRCUIT ENGINE TEST PASSED")
        print(f"Circuit validation: {validation.valid}")
        print(f"Supply node voltage: {supply_voltage:.6f} V")
        print(f"R1 current: {current:.6f} A")
        print(f"R1 power: {power:.6f} W")
        print("Solver outcome: success")
        print("Calculation formulas executed in Python: NO")
    finally:
        await client.aclose()


if __name__ == "__main__":
    asyncio.run(run())
