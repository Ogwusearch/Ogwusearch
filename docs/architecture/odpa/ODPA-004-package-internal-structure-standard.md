# ODPA-004 — Package Internal Structure Standard

**Status:** Draft — Not Approved
**Version:** 0.1.0
**Document ID:** ODPA-004

## 1. Purpose

This standard defines recommended internal organization for reusable
Ogwusearch packages.

The objective is consistent discoverability and clear responsibility,
not identical directory structures across unrelated domains.

## 2. Structural principles

A package structure must:

- Reflect the package's domain responsibility.
- Separate public contracts from private implementation.
- Keep related behavior cohesive.
- Avoid unnecessary abstraction layers.
- Support isolated testing.
- Make the public entry point discoverable.
- Avoid exposing internal file layout as a public contract.

## 3. Recommended baseline

A package may use the following structure where justified:

```text
package-name/
├── src/
│   ├── domain/
│   ├── models/
│   ├── types/
│   ├── validation/
│   ├── services/
│   ├── errors/
│   └── index.ts
├── tests/
├── docs/
├── package.json
├── tsconfig.json
└── README.md
```

This is a recommended reference structure, not a requirement to
create empty directories.

## 4. Directory responsibilities

| Directory | Responsibility |
|---|---|
| domain | Domain rules and behavior |
| models | Domain-owned data models |
| types | Package-owned type definitions |
| validation | Input and invariant validation |
| services | Cohesive application or domain services |
| errors | Package-specific error definitions |
| tests | Automated verification |
| docs | Package-specific technical documentation |

A package may use additional directories when their purpose is clear.

## 5. Domain-specific structures

Engineering packages may organize around:

- assumptions
- calculation
- profile
- trace
- validation
- analysis
- topology
- models

The structure must follow actual domain responsibilities.

A circuit solver and a telemetry adapter do not need identical
internal layouts.

## 6. Public entry point

The package must have a clearly identified public entry point.

The root entry point should expose only intentionally supported
contracts and capabilities.

Internal modules must not become public merely because their files
are importable.

## 7. Separation of concerns

The following concerns should remain distinguishable:

- Domain logic.
- Input validation.
- Data contracts.
- External adapters.
- Persistence.
- Infrastructure.
- Public API composition.

Do not introduce a layer when it adds no meaningful separation.

## 8. Testing structure

Tests must be discoverable and organized by the behavior they verify.

Tests should cover public behavior rather than depend excessively
on private implementation details.

Shared test helpers must not become undocumented production APIs.

## 9. Documentation

Every reusable package must have a README that identifies:

- Package purpose.
- Domain ownership.
- Supported capabilities.
- Installation or workspace usage.
- Public API entry points.
- Dependencies.
- Verification commands.
- Limitations and assumptions.
- Current lifecycle status.

## 10. Exceptions

A package may use a different structure when justified by its domain,
runtime, or implementation constraints.

The deviation must be documented when it materially affects
discoverability, public contracts, or dependency boundaries.

## 11. Acceptance criteria

A package structure is acceptable when responsibilities are clear,
public entry points are intentional, tests are discoverable, and
unnecessary layers or duplicate implementations are avoided.
---

## Package entrypoint clarification

**Review marker:** ODPA-REVIEW-CORRECTIONS-20261201
**Status:** Draft clarification — Not Approved

Package entrypoints must distinguish the following concepts:

1. Source entrypoint: the source file from which a package
   exposes its intended API.
2. Runtime entrypoint: the built JavaScript or equivalent
   runtime artifact consumed by supported environments.
3. Type declaration entrypoint: the declarations describing
   the supported type-level API.
4. Export map: the package manifest declaration controlling
   supported package entrypoints and subpaths.

These concepts may point to different files.

A source file being importable does not automatically make
it a supported public entrypoint.

The internal directory structure must not be treated as
an implicit export contract.

The package structure should make the intended public
entrypoints discoverable while keeping implementation
details private.

---

## Review clarification — entrypoint terminology

**Review marker:** ODPA-PHASE-2-1-CORRECTIONS
**Status:** Draft clarification — Not Approved

Package structure reviews must distinguish the following concepts:

- **Source entrypoint:** the source file or module from which package
  functionality is organized or exposed during development.
- **Built runtime entrypoint:** the emitted JavaScript or other runtime
  artifact consumers execute.
- **Type declaration entrypoint:** the emitted or published type
  declaration artifact used by TypeScript consumers.
- **Export map:** the package manifest declarations that define supported
  package import paths and their corresponding conditions or artifacts.

These concepts are related but are not interchangeable.

A source file being importable through a relative path does not make it a
supported package API. A source entrypoint does not prove that the
corresponding runtime artifact or type declaration is correctly built
or exported.

Package structure verification must inspect the relevant source,
manifest export declarations, build output, runtime artifacts, and type
declarations. Any missing or unverified layer must be recorded as such.
