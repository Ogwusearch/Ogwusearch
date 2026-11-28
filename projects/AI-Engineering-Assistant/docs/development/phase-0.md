# Phase 0 implementation and acceptance

## Objective

Establish a typed, testable Python foundation without modifying existing TypeScript packages or
claiming integration that has not been verified.

## Included files

- `pyproject.toml`, `.python-version`, `.env.example`, `.gitignore`
- `src/ogwusearch_ai/config`: validated settings
- `src/ogwusearch_ai/contracts`: engine request/result envelope
- `src/ogwusearch_ai/application`: port, use case and composition root
- `src/ogwusearch_ai/infrastructure`: fail-closed engine adapter and logging
- `src/ogwusearch_ai/cli.py`: diagnostic command
- `tests`: unit, integration-safety and acceptance tests
- `docs`: architecture, ADRs, and integration contract

## Acceptance criteria

- [x] Importable Python package with Python 3.12+ metadata.
- [x] Pydantic v2 validation for configuration and engine envelopes.
- [x] Application service depends on a Protocol, not a concrete transport.
- [x] Result provenance fields can be retained in the response envelope.
- [x] Failed engine results remain failed.
- [x] Request/engine identity mismatches are rejected.
- [x] Default adapter fails closed; no fabricated engineering result.
- [x] Automated tests cover these guarantees.
- [ ] Install and run in the target monorepo environment using uv.
- [ ] Review actual Python project directory and merge generated files safely.
- [ ] Review real TypeScript API/MCP source contracts before Phase 1.

## Not included

No agent prompts, LangGraph, circuit topology design, formulas, component catalog, ngspice,
KiCad drawing generation, database schema, REST resources or MCP server are implemented in this
phase. They belong to later phases and require their own acceptance tests.
