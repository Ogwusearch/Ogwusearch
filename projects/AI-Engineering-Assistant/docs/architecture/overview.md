# Architecture overview — Phase 0

## Boundary

The Python application is an orchestration/client layer. It owns workflow coordination and
human-facing explanations; the existing TypeScript engineering packages own deterministic
calculations, unit handling, validation and circuit-engine behavior.

```mermaid
flowchart LR
    User[Engineer / future API client] --> App[Python application services]
    App --> Port[EngineeringEngine Protocol]
    Port -. future verified adapter .-> API[Existing TypeScript API or MCP]
    API --> Types[engineering-types]
    API --> Units[engineering-units]
    API --> Validation[engineering-validation]
    API --> Core[engineering-core]
    API --> Circuit[circuit-engine]
    Port -. Phase 0 default .-> FailClosed[Unconfigured adapter]
```

The dotted production connection is not implemented. The Phase 0 default adapter raises an
explicit exception and cannot emit a calculation result.

## Dependency direction

`domain` and `contracts` do not depend on infrastructure. Application services depend on the
`EngineeringEngine` Protocol. Infrastructure implements the port. The composition root selects
the implementation. The test double exists only in tests.

## Deferred concerns

LangGraph and specialist agents (Phase 3); simulation adapter (Phase 4); component intelligence
(Phase 5); KiCad/report artifacts (Phase 6); REST/MCP, persistence, authorization and full
observability (Phase 7). This ordering may be refined after the actual API/MCP contracts are read.
