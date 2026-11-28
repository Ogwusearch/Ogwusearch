# Phase 2 — Circuit engineering core

## Scope

Phase 2 adds a typed circuit specification, explicit requirements, requirements
readiness assessment, acceptance-criteria evaluation, and a deterministic DC workflow.
The Python application does not implement electrical formulas or duplicate the
TypeScript topology validator.

## Domain model

- `CircuitSpecification` is the revisioned application aggregate.
- `CircuitRequirements` records the objective, analysis type, reference node,
  required nodes/components, and measurable acceptance criteria.
- `MeasurementRequirement` expresses an expected value with absolute tolerance,
  inclusive minimum, inclusive maximum, or a combination of those limits.
- `assess_requirements` checks completeness and that requirement references point to
  declared circuit IDs. It does not replace circuit topology validation.

## Workflow sequence

1. Assess requirements.
2. Stop for missing or invalid requirements.
3. Call TypeScript `validateCircuit` through `CircuitEngineOperations`.
4. Stop if topology validation fails.
5. Call TypeScript `solveLinearDcCircuit`.
6. Preserve an unsuccessful solver union result as `analysis_failed`.
7. Compare measurements returned by TypeScript against explicit acceptance criteria.
8. Return `ready_for_engineer_review` only when every supplied criterion is met.

No workflow status grants engineering approval. `requires_human_review` remains true
and `engineering_approval_granted` remains false.

## Supported analysis

The current workflow supports only `linear_dc`, matching the inspected TypeScript
circuit engine. The solver supports resistors and independent ideal voltage/current
sources. Other structurally recognized component kinds can pass structural validation
but may return `UNSUPPORTED_COMPONENT` from the linear DC solver. That failure is
preserved and never represented as a successful analysis.

No AC, transient, nonlinear semiconductor, thermal, tolerance, PCB, protection,
installation, or physical safety analysis is claimed by this phase.

## Measurement criteria

Supported quantity names:

- `node_voltage_v`: node voltage, keyed by node ID.
- `branch_voltage_v`: component terminal voltage, keyed by component ID.
- `branch_current_a`: component current, keyed by component ID.
- `branch_power_w`: component power, keyed by component ID.

Expected-value tolerance is absolute and uses the same unit as the measurement.
Minimum and maximum are inclusive. A requested measurement absent from the solver
response is `unavailable`, never a pass.

## Human review

A result marked `ready_for_engineer_review` only means the configured measurable
criteria matched the solver output. It is not a safety certification, design approval,
compliance statement, or permission to build or energize physical hardware.
An appropriately qualified engineer must review assumptions, ratings, thermal limits,
protection, layout, simulation scope, applicable standards, and construction risks.

## Running tests

From `projects/AI-Engineering-Assistant`:

```bash
uv run pytest -v
uv run ruff check .
uv run mypy
```

## Reference fixture

`data/reference-circuits/12v-source-1kohm-resistor.json` contains a circuit
specification and acceptance criteria. It does not contain computed results; the
TypeScript circuit engine remains the source of solver outputs.
