# Phase 3 — Slice 1: LangGraph foundation and requirements gate

## Scope

This slice introduces LangGraph state management, a provider-neutral requirements-agent interface, clarification routing, and an explicit engineer-review gate.

## Safety boundaries

- No concrete LLM provider is configured by this slice.
- A provider must return structured readiness and clarification questions.
- `ready` is not engineering approval.
- No circuit is designed or calculated in this graph yet.
- Phase 2 remains authoritative for requirements assessment and deterministic engineering. The application composition layer must adapt its `assess_requirements` result into `RequirementsAgentResult`; do not let an LLM set readiness without validating the normalized requirements through Phase 2.
- No changes are made to TypeScript packages or services.

## Install

Merge `langgraph>=1.0,<2` into project dependencies, then run:

```bash
uv sync --extra dev
uv run pytest -v
uv run ruff check .
uv run mypy
```

The tests use fake injected providers and do not require API keys or network access.
