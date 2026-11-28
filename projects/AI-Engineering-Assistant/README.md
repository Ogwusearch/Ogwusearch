# Ogwusearch AI Engineering Assistant — Phase 0

This is the Python foundation for the Ogwusearch Agentic AI Electrical Circuit Assistant.
It is designed to live at `projects/AI-Engineering-Assistant/` in the Ogwusearch pnpm monorepo.

## Non-negotiable engineering boundary

Python coordinates requirements, workflows, explanations and documentation. It does **not**
replace or reimplement deterministic engineering calculations. The TypeScript Ogwusearch
engineering packages remain authoritative. Phase 0 defines a typed integration port, but the
production adapter is deliberately unconfigured because no verified API contract or endpoint
was included in the repository inspection output.

No calculation is performed by this Phase 0 application. The default adapter fails closed with
`IntegrationNotConfigured`; the test stub exists only under the test suite.

## Phase 0 scope

- Python package and environment configuration.
- Pydantic v2 contracts for opaque engine requests/results and execution metadata.
- Dependency-injected application service and an explicit engine port.
- Fail-closed adapter for the not-yet-verified TypeScript integration.
- CLI diagnostic, standard-library logging, documentation and unit/contract tests.

LangGraph, FastAPI endpoints, PostgreSQL, SQLAlchemy/Alembic, ngspice, KiCad generation,
component sourcing, MCP exposure and production observability are intentionally staged for later
phases. The installed KiCad CLI is not used by this foundation.

## Requirements

- Python 3.12–3.14.
- `uv` for reproducible environment and command management.

Install uv using the official installation instructions at <https://docs.astral.sh/uv/>.

## Installation

From this directory:

```bash
uv sync --extra dev
cp .env.example .env
```

The `.env` copy is optional; defaults are safe for local development. Do not commit secrets.

## Run

```bash
uv run ogwusearch-ai doctor
uv run pytest
uv run ruff check .
uv run mypy
```

Equivalent module entry point:

```bash
uv run python -m ogwusearch_ai doctor
```

## Expected Phase 0 diagnostic

The diagnostic reports the configured application environment and explicitly reports the
Ogwusearch deterministic-engine integration as **PENDING / NOT CONFIGURED**. This is expected;
it is not a successful integration test and does not imply that a remote engine is reachable.

## Integration contract

See `docs/architecture/engine-integration-contract.md`. Before implementing a real HTTP or MCP
adapter, inspect and approve the public exports and actual request/response contracts of:

- `@ogwusearch/engineering-types`
- `@ogwusearch/engineering-units`
- `@ogwusearch/engineering-validation`
- `@ogwusearch/engineering-core`
- `@ogwusearch/circuit-engine`

Also inspect `services/engineering-api` and `services/engineering-mcp`; their existence alone
does not establish endpoint paths, authentication requirements or supported operations.

## Monorepo safety

The original repository inspection reported pre-existing changes in
`packages/engineering-core/tests/integration/foundation-calculation.test.ts` and an untracked
`projects/AI-Engineering-Assistant/` directory. Review and preserve those changes. This bundle
is a delivery artifact; it does not modify your local monorepo automatically.

## Current limitations

- No verified TypeScript API/MCP endpoint or wire schema has been bound to Python.
- No production engine adapter is enabled.
- No circuit calculations, component ratings or simulation outcomes are generated.
- No ngspice executable was present in the supplied environment inspection.
- This phase has no database, authentication, REST API or MCP server.

These are explicit phase boundaries, not hidden fallbacks.

## Repository inspection basis

The supplied inspection output confirms the pnpm workspace and local packages. It also reports
Python 3.14.4, `uv` unavailable, `ngspice` unavailable and KiCad CLI 10.0.8. The Python package
therefore targets the available Python 3.14 interpreter while retaining declared support for
Python 3.12–3.14. The generated bundle does not modify the existing TypeScript workspace.

`uv sync --extra dev` will resolve and create `uv.lock` on first setup. Commit that lockfile to
the monorepo after reviewing the resolution so CI and developer machines use the same dependency
versions.
