# Phase 1 contract mapping: TypeScript source to Python

## Inspection basis

This mapping is based on the inspected public exports and implementations in:

- `packages/engineering-types/src/index.ts`
- `packages/engineering-types/src/calculation/{input,output,result,status,context}.ts`
- `packages/engineering-types/src/validation/{issue,error,warning}.ts`
- `packages/engineering-types/src/trace/{step,trace}.ts`
- `packages/engineering-types/src/assumptions/assumption.ts`
- `packages/engineering-types/src/common/{metadata,identifier}.ts`
- `packages/circuit-engine/src/index.ts`
- `packages/circuit-engine/src/contracts/circuit.ts`
- `packages/circuit-engine/src/validation/validate-circuit.ts`
- `packages/circuit-engine/src/analysis/linear-dc-solver.ts`
- `packages/engineering-core/src/calculation/{execute,definition,types}.ts`
- `packages/engineering-core/src/result/create-result.ts`

## Contract decisions

1. Pydantic models under `contracts/engineering_types.py` mirror the inspected calculation result, context, issue, error, warning, trace, assumption, and metadata shapes.
2. Pydantic models under `contracts/circuit.py` mirror the circuit definition, validation result, and linear DC solver result shapes.
3. JSON field aliases preserve the TypeScript camelCase names at the transport boundary. The Python source uses snake_case attributes.
4. Unknown fields are rejected to make contract drift visible during development.
5. TypeScript `unknown` fields are represented as Pydantic `JsonValue`/JSON objects. A JSON transport cannot preserve JavaScript functions, symbols, cyclic objects, or `undefined` values; the future TypeScript transport must normalize values before serialization.
6. TypeScript `readonly` is represented by frozen Pydantic models and immutable tuples where useful. JSON serialization still produces arrays.
7. The TypeScript `EngineeringId` is a string alias; Python therefore preserves IDs as strings and does not require UUIDs.

## Important distinction: generic calculation lifecycle

`CalculationInput` contains only optional metadata, and `CalculationOutput` is an empty base interface. Domain engines provide their own concrete input/output fields.

`executeCalculation` accepts a `CalculationDefinition` containing runtime functions (`validate`, `assumptions`, `warnings`, and `calculate`). A function-bearing definition is not a JSON request and cannot be invoked remotely merely by mirroring the generic TypeScript types. A domain-specific operation registry and concrete input schemas are required before generic calculation execution can be exposed over REST or MCP.

The generic `CalculationResult<TOutput>` envelope can nevertheless be represented and validated as a JSON result contract in Python.

## Circuit engine capability observed

The inspected circuit contract has nodes, components, terminal-to-node mappings, and primitive parameter values. The structural validator supports the component kinds listed in `CircuitComponentKind` and checks IDs, terminals, and node references.

The linear DC solver is narrower than the component-kind union. Its implementation currently accepts only resistors, independent ideal voltage sources, and independent ideal current sources. It returns node voltages and per-branch voltage/current/power, or a structured failure. It requires exactly one reference node.

Do not infer that a component accepted by structural validation is supported by the linear DC solver. For example, a BJT may be a structurally recognized component kind while the linear DC solver reports `UNSUPPORTED_COMPONENT`.

## Current integration status

The inspected `services/engineering-api/src` and `services/engineering-mcp/src` files contain barrel files only; their top-level `index.ts` files export nothing. No REST routes, controllers, MCP tools, transport schemas, or authorization behavior were present in the inspected source. Therefore:

- No production HTTP or MCP adapter is implemented here.
- `CircuitEngine` is a Python Protocol, not a claim of connectivity.
- `UnconfiguredCircuitEngine` fails closed.
- `FakeCircuitEngine` is a test double with canned outcomes and performs no electrical calculations.
- Production integration remains pending until an authorized TypeScript transport is implemented and its wire contract is verified.

## Next integration contract to implement in TypeScript

A future transport should expose the existing operations without changing their engineering semantics:

- `validateCircuit(circuit: CircuitDefinition) -> CircuitValidationResult`
- `solveLinearDcCircuit(circuit: CircuitDefinition) -> LinearDcSolverResult`

The transport must preserve `valid`, issue codes, messages, paths, solver success/failure, numeric outputs, and version/provenance metadata. Authentication, authorization, request limits, timeouts, and audit events must be added at the service boundary before production use.
