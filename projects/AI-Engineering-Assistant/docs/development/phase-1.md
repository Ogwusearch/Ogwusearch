# Phase 1: contract-first engineering integration slice

## Objective

Establish a verified Python representation of the currently inspected TypeScript engineering contracts and a typed application port for the concrete circuit-engine operations.

## Implemented in this slice

- Pydantic wire representations of shared engineering types.
- Pydantic circuit definition and validation contracts.
- Discriminated linear DC solver success/failure contract.
- `CircuitEngine` application Protocol.
- `CircuitEngineOperations` delegation service.
- Fail-closed unconfigured adapter.
- Canned fake adapter for tests; it does not run engineering math.
- Contract, delegation, and fail-closed tests.
- Contract mapping and known capability limitations documentation.

## Not implemented

- No TypeScript REST API endpoints.
- No TypeScript MCP tools.
- No production HTTP or MCP adapter in Python.
- No generic runtime calculation-definition transport.
- No duplicated solver or validation formulas.

## Acceptance commands

From `projects/AI-Engineering-Assistant`:

```bash
uv run pytest -v
uv run ruff check .
uv run mypy
```

The contract tests verify serialization shape and typed result preservation. Fake-engine tests verify delegation only; their canned numbers/messages are not a reference calculation oracle. Production integration is accepted only after an actual TypeScript transport exists and Python integration tests exercise it.
