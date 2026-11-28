# Deterministic engine integration contract

## Status

**Production integration: PENDING.** The repository inspection output lists the TypeScript
packages and service directories, but it does not include the source exports, route registrations,
MCP tool schemas, authentication rules or runtime deployment addresses.

## Python port

`ogwusearch_ai.application.ports.engineering_engine.EngineeringEngine` is the only application
boundary for deterministic calculations. It accepts `EngineRequest` and returns `EngineResult`.
The current envelope is transport-neutral and keeps engine payloads opaque so it does not create
an unapproved duplicate of TypeScript domain types.

## Required verification before an adapter is written

1. Read package `src/index.ts` files and relevant exported TypeScript types.
2. Read `services/engineering-api` route registration, request/response schemas and auth middleware.
3. Read `services/engineering-mcp` tool registration and schemas.
4. Confirm supported circuit operations and which service owns each operation.
5. Confirm unit representation, numeric precision, warnings/errors, assumptions, traces and engine version metadata.
6. Agree versioned wire contracts and contract tests with the TypeScript service.
7. Only then implement HTTPX or MCP transport and end-to-end tests.

## Invariants

- Do not invent endpoint paths, payload keys or authentication headers.
- Do not reproduce Ohm's law, network solving or other formulas in Python.
- Do not coerce, normalize or discard units, assumptions, warnings, errors, trace steps or engine metadata.
- A failed engine response remains failed.
- A timeout, transport error or schema mismatch is an error, never a successful calculation.
- Test doubles are test-only and must not be selected in production composition.
