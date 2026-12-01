# Ogwusearch Engineering Engine Registry

- Registry generated: 20261130T014306Z UTC
- Repository: `/home/ogwu/workspace/Ogwusearch`
- Registry status: **Draft — requires engineering-owner review and approval**
- Inventory scope: immediate package directories under `packages/` and application directories under `projects/`.
- Evidence policy: filesystem and package metadata are evidence of presence, not proof of engineering correctness.

## 1. Registry governance

This document is the proposed authoritative inventory of Ogwusearch engineering packages, engines, shared foundations, and consuming applications.

An engine must not be marked production-ready merely because its package or source files exist. Verify its implementation, contracts, engineering correctness, tests, and documentation before approving its status.

Do not include independent workspaces or other organizations in this registry.

## 2. Status definitions

| Status | Meaning |
|---|---|
| Source present — implementation not independently verified | Package source was discovered; correctness and completeness remain unaudited. |
| Package present — source not detected | Package metadata exists but source was not detected in `src/` or `lib/`. |
| Audited — pending approval | Requires manual evidence and engineering review before assignment. |
| Approved | Explicitly reviewed and approved by the engineering owner. |
| Deprecated | Retained for historical traceability; no longer recommended for new consumers. |

## 3. Engineering engine inventory

| Package | Directory | Responsibility | Observed status |
|---|---|---|---|
| `@ogwusearch/battery-engine` | `packages/battery-engine` | This module contains the battery engineering logic for SolarAudit. | Source present — implementation not independently verified |
| `@ogwusearch/circuit-engine` | `packages/circuit-engine` | **Circuit topology, structural validation, and linear DC circuit analysis for the Ogwusearch Engineering platform.** | Source present — implementation not independently verified |
| `@ogwusearch/electrical-engine` | `packages/electrical-engine` | Engineering Architecture & Development Blueprint · Revision 1.0 · Proposed · Not Approved | Source present — implementation not independently verified |
| `@ogwusearch/engineering-core` | `packages/engineering-core` | Core engineering calculation infrastructure for the Ogwusearch engineering platform. | Source present — implementation not independently verified |
| `@ogwusearch/engineering-telemetry` | `packages/engineering-telemetry` | Framework-free telemetry infrastructure for Ogwusearch Engineering. | Source present — implementation not independently verified |
| `@ogwusearch/engineering-tools` | `packages/engineering-tools` | Not documented; engineering review required. | Source present — implementation not independently verified |
| `@ogwusearch/engineering-types` | `packages/engineering-types` | Shared type contracts for the Ogwusearch engineering system. | Source present — implementation not independently verified |
| `@ogwusearch/engineering-units` | `packages/engineering-units` | A reusable, strongly typed unit and quantity foundation for the Ogwusearch engineering platform. | Source present — implementation not independently verified |
| `@ogwusearch/engineering-validation` | `packages/engineering-validation` | @ogwusearch/engineering-validation | Source present — implementation not independently verified |
| `@ogwusearch/load-engine` | `packages/load-engine` | A deterministic engineering calculation engine for electrical load analysis and load-energy calculations. | Source present — implementation not independently verified |
| `@ogwusearch/solar-engine` | `packages/solar-engine` | Domain-specific solar engineering calculation infrastructure for the Ogwusearch Engineering platform. | Source present — implementation not independently verified |

## 4. Shared engineering and supporting packages

| Package | Directory | Responsibility | Observed status |
|---|---|---|---|
| `@ogwusearch/auth` | `packages/auth` | `@ogwusearch/auth` provides the shared authentication contracts and utilities used by OGWUSEARCH applications and services. | Source present — implementation not independently verified |
| `@ogwusearch/authorization` | `packages/authorization` | `@ogwusearch/authorization` provides the shared authorization contracts used by OGWUSEARCH applications and services. | Source present — implementation not independently verified |

## 5. Application inventory

| Application | Directory | Responsibility | Observed status |
|---|---|---|---|
| `@ogwusearch/solar-audit` | `projects/SolarAudit` | SolarAudit is the application project for performing, organizing, executing, and storing solar engineering audits using the Ogwusearch Solar Engine. | Source present — implementation not independently verified |
| `@ogwusearch/engineering-dashboard` | `projects/engineering-dashboard` | Not documented; engineering review required. | Source present — implementation not independently verified |
| `@ogwusearch/engineering-observability` | `projects/engineering-observability` | Not documented; engineering review required. | Source present — implementation not independently verified |
| `ogwusearch-labs` | `projects/ogswebapp` | The official portfolio website for **Ogwusearch**, showcasing software engineering, AI systems, electronics, and engineering projects. | Source present — implementation not independently verified |

## 6. Package technical records

### @ogwusearch/auth

- **Category:** Shared/supporting package
- **Directory:** `packages/auth`
- **Responsibility:** `@ogwusearch/auth` provides the shared authentication contracts and utilities used by OGWUSEARCH applications and services.
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 18
- **Public API / exports:** .

**Dependencies**

- No runtime/peer/optional dependencies declared.

**Test inventory**

- No matching test files detected.

### @ogwusearch/authorization

- **Category:** Shared/supporting package
- **Directory:** `packages/authorization`
- **Responsibility:** `@ogwusearch/authorization` provides the shared authorization contracts used by OGWUSEARCH applications and services.
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 1
- **Public API / exports:** .

**Dependencies**

- No runtime/peer/optional dependencies declared.

**Test inventory**

- No matching test files detected.

### @ogwusearch/battery-engine

- **Category:** Engineering engine
- **Directory:** `packages/battery-engine`
- **Responsibility:** This module contains the battery engineering logic for SolarAudit.
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 21
- **Public API / exports:** .

**Dependencies**

- `@ogwusearch/engineering-core` — dependencies: workspace:*
- `@ogwusearch/engineering-types` — dependencies: workspace:*
- `@ogwusearch/engineering-units` — dependencies: workspace:*
- `@ogwusearch/engineering-validation` — dependencies: workspace:*

**Test inventory**

- `src/__tests__/calculation.test.ts`
- `src/__tests__/regression.test.ts`
- `src/__tests__/validation.test.ts`

**Consuming applications (package metadata evidence)**

- No exact dependency reference detected in discovered application package metadata.

### @ogwusearch/circuit-engine

- **Category:** Engineering engine
- **Directory:** `packages/circuit-engine`
- **Responsibility:** **Circuit topology, structural validation, and linear DC circuit analysis for the Ogwusearch Engineering platform.**
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 6
- **Public API / exports:** .

**Dependencies**

- `@ogwusearch/engineering-core` — dependencies: workspace:*
- `@ogwusearch/engineering-types` — dependencies: workspace:*
- `@ogwusearch/engineering-units` — dependencies: workspace:*
- `@ogwusearch/engineering-validation` — dependencies: workspace:*

**Test inventory**

- `src/__tests__/circuit.test.ts`
- `src/__tests__/linear-dc-solver.test.ts`

**Consuming applications (package metadata evidence)**

- No exact dependency reference detected in discovered application package metadata.

### @ogwusearch/electrical-engine

- **Category:** Engineering engine
- **Directory:** `packages/electrical-engine`
- **Responsibility:** Engineering Architecture & Development Blueprint · Revision 1.0 · Proposed · Not Approved
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 1
- **Public API / exports:** src/index.ts

**Dependencies**

- No runtime/peer/optional dependencies declared.

**Test inventory**

- No matching test files detected.

**Consuming applications (package metadata evidence)**

- No exact dependency reference detected in discovered application package metadata.

### @ogwusearch/engineering-core

- **Category:** Engineering engine
- **Directory:** `packages/engineering-core`
- **Responsibility:** Core engineering calculation infrastructure for the Ogwusearch engineering platform.
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 21
- **Public API / exports:** .

**Dependencies**

- `@ogwusearch/engineering-types` — dependencies: workspace:*
- `@ogwusearch/engineering-units` — dependencies: workspace:*
- `@ogwusearch/engineering-validation` — dependencies: workspace:*

**Test inventory**

- `tests/calculation/context.test.ts`
- `tests/calculation/definition.test.ts`
- `tests/calculation/execute.test.ts`
- `tests/calculation/lifecycle.test.ts`
- `tests/formulas/power.test.ts`
- `tests/integration/dependency-graph.test.ts`
- `tests/integration/foundation-calculation.test.ts`
- `tests/result/result-invariants.test.ts`
- `tests/result/result.test.ts`
- `tests/trace/trace-builder.test.ts`
- `tests/validation/validate-input.test.ts`

**Consuming applications (package metadata evidence)**

- No exact dependency reference detected in discovered application package metadata.

### @ogwusearch/engineering-telemetry

- **Category:** Engineering engine
- **Directory:** `packages/engineering-telemetry`
- **Responsibility:** Framework-free telemetry infrastructure for Ogwusearch Engineering.
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 11
- **Public API / exports:** .

**Dependencies**

- No runtime/peer/optional dependencies declared.

**Test inventory**

- `tests/aggregation.test.ts`
- `tests/memory-storage.test.ts`
- `tests/telemetry.test.ts`

**Consuming applications (package metadata evidence)**

- `@ogwusearch/engineering-observability`

### @ogwusearch/engineering-tools

- **Category:** Engineering engine
- **Directory:** `packages/engineering-tools`
- **Responsibility:** Not documented; engineering review required.
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 2
- **Public API / exports:** .

**Dependencies**

- `@ogwusearch/engineering-types` — dependencies: workspace:*

**Test inventory**

- No matching test files detected.

**Consuming applications (package metadata evidence)**

- No exact dependency reference detected in discovered application package metadata.

### @ogwusearch/engineering-types

- **Category:** Engineering engine
- **Directory:** `packages/engineering-types`
- **Responsibility:** Shared type contracts for the Ogwusearch engineering system.
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 14
- **Public API / exports:** .

**Dependencies**

- No runtime/peer/optional dependencies declared.

**Test inventory**

- `tests/identifier.test.ts`

**Consuming applications (package metadata evidence)**

- `@ogwusearch/solar-audit`
- `@ogwusearch/engineering-observability`

### @ogwusearch/engineering-units

- **Category:** Engineering engine
- **Directory:** `packages/engineering-units`
- **Responsibility:** A reusable, strongly typed unit and quantity foundation for the Ogwusearch engineering platform.
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 22
- **Public API / exports:** .

**Dependencies**

- `@ogwusearch/engineering-types` — dependencies: workspace:*

**Test inventory**

- `tests/conversion.test.ts`

**Consuming applications (package metadata evidence)**

- No exact dependency reference detected in discovered application package metadata.

### @ogwusearch/engineering-validation

- **Category:** Engineering engine
- **Directory:** `packages/engineering-validation`
- **Responsibility:** @ogwusearch/engineering-validation
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 21
- **Public API / exports:** .

**Dependencies**

- `@ogwusearch/engineering-types` — dependencies: workspace:*

**Test inventory**

- `src/checks/equality.test.ts`

**Consuming applications (package metadata evidence)**

- No exact dependency reference detected in discovered application package metadata.

### @ogwusearch/load-engine

- **Category:** Engineering engine
- **Directory:** `packages/load-engine`
- **Responsibility:** A deterministic engineering calculation engine for electrical load analysis and load-energy calculations.
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 34
- **Public API / exports:** .

**Dependencies**

- `@ogwusearch/engineering-core` — dependencies: workspace:*
- `@ogwusearch/engineering-types` — dependencies: workspace:*
- `@ogwusearch/engineering-units` — dependencies: workspace:*
- `@ogwusearch/engineering-validation` — dependencies: workspace:*

**Test inventory**

- `src/__tests__/calculation.test.ts`
- `src/__tests__/regression.test.ts`
- `src/__tests__/validation.test.ts`

**Consuming applications (package metadata evidence)**

- `@ogwusearch/solar-audit`

### @ogwusearch/solar-engine

- **Category:** Engineering engine
- **Directory:** `packages/solar-engine`
- **Responsibility:** Domain-specific solar engineering calculation infrastructure for the Ogwusearch Engineering platform.
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 416
- **Public API / exports:** .

**Dependencies**

- `@ogwusearch/battery-engine` — dependencies: workspace:*
- `@ogwusearch/engineering-core` — dependencies: workspace:*
- `@ogwusearch/engineering-types` — dependencies: workspace:*
- `@ogwusearch/engineering-units` — dependencies: workspace:*
- `@ogwusearch/engineering-validation` — dependencies: workspace:*

**Test inventory**

- `src/modules/bom/__tests__/calculation.test.ts`
- `src/modules/bom/__tests__/regression.test.ts`
- `src/modules/bom/__tests__/validation.test.ts`
- `src/modules/cable/__tests__/calculation.test.ts`
- `src/modules/cable/__tests__/regression.test.ts`
- `src/modules/cable/__tests__/validation.test.ts`
- `src/modules/charge-controller/__tests__/calculation.test.ts`
- `src/modules/charge-controller/__tests__/regression.test.ts`
- `src/modules/charge-controller/__tests__/validation.test.ts`
- `src/modules/costing/__tests__/calculation.test.ts`
- `src/modules/costing/__tests__/regression.test.ts`
- `src/modules/costing/__tests__/validation.test.ts`
- `src/modules/earthing/__tests__/calculation.test.ts`
- `src/modules/earthing/__tests__/regression.test.ts`
- `src/modules/earthing/__tests__/validation.test.ts`
- `src/modules/energy/__tests__/calculation.test.ts`
- `src/modules/energy/__tests__/regression.test.ts`
- `src/modules/energy/__tests__/validation.test.ts`
- `src/modules/generator/__tests__/calculation.test.ts`
- `src/modules/generator/__tests__/regression.test.ts`
- `src/modules/generator/__tests__/validation.test.ts`
- `src/modules/inverter/__tests__/calculation.test.ts`
- `src/modules/inverter/__tests__/regression.test.ts`
- `src/modules/inverter/__tests__/validation.test.ts`
- `src/modules/load/__tests__/calculation.test.ts`
- `src/modules/load/__tests__/regression.test.ts`
- `src/modules/load/__tests__/validation.test.ts`
- `src/modules/peak-demand/__tests__/calculation.test.ts`
- `src/modules/peak-demand/__tests__/regression.test.ts`
- `src/modules/peak-demand/__tests__/validation.test.ts`
- `src/modules/protection/__tests__/calculation.test.ts`
- `src/modules/protection/__tests__/regression.test.ts`
- `src/modules/protection/__tests__/validation.test.ts`
- `src/modules/pv-array/__tests__/calculate.test.ts`
- `src/modules/pv-array/__tests__/validation.test.ts`
- `src/modules/pv-sizing/__tests__/calculation.test.ts`
- `src/modules/pv-sizing/__tests__/regression.test.ts`
- `src/modules/pv-sizing/__tests__/validation.test.ts`
- `src/modules/pv-string/__tests__/calculate.test.ts`
- `src/modules/pv-string/__tests__/validation.test.ts`
- `src/modules/reports/__tests__/calculation.test.ts`
- `src/modules/reports/__tests__/regression.test.ts`
- `src/modules/reports/__tests__/validation.test.ts`
- `src/modules/system-validation/__tests__/calculation.test.ts`
- `src/modules/system-validation/__tests__/regression.test.ts`
- `src/modules/system-validation/__tests__/validation.test.ts`
- `src/modules/voltage-drop/__tests__/calculation.test.ts`
- `src/modules/voltage-drop/__tests__/regression.test.ts`
- `src/modules/voltage-drop/__tests__/validation.test.ts`
- `tests/integration/commercial-system.test.ts`
- `tests/integration/hybrid-system.test.ts`
- `tests/integration/residential-system.test.ts`

**Consuming applications (package metadata evidence)**

- `@ogwusearch/solar-audit`
- `@ogwusearch/engineering-dashboard`

### @ogwusearch/solar-audit

- **Category:** Application / project
- **Directory:** `projects/SolarAudit`
- **Responsibility:** SolarAudit is the application project for performing, organizing, executing, and storing solar engineering audits using the Ogwusearch Solar Engine.
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 52
- **Public API / exports:** src/index.ts

**Dependencies**

- `@ogwusearch/engineering-types` — dependencies: workspace:*
- `@ogwusearch/load-engine` — dependencies: workspace:*
- `@ogwusearch/solar-engine` — dependencies: workspace:*
- `better-sqlite3` — dependencies: ^13.2.0

**Test inventory**

- `tests/application/add-load.test.ts`
- `tests/application/create-audit.test.ts`
- `tests/application/create-project.test.ts`
- `tests/application/execute-audit.test.ts`
- `tests/application/get-audit-details.test.ts`
- `tests/application/get-audit-results.test.ts`
- `tests/application/public-api.test.ts`
- `tests/application/results/save-result.test.ts`
- `tests/application/run-audit.test.ts`
- `tests/infrastructure/persistence/memory/memory-audit-repository.test.ts`
- `tests/infrastructure/persistence/memory/memory-load-repository.test.ts`
- `tests/infrastructure/persistence/memory/memory-project-repository.test.ts`
- `tests/infrastructure/persistence/memory/memory-result-repository.test.ts`
- `tests/infrastructure/persistence/sqlite/sqlite-database-persistence.test.ts`
- `tests/infrastructure/persistence/sqlite/sqlite-entity-parsers.test.ts`
- `tests/infrastructure/persistence/sqlite/sqlite-payload-validation.test.ts`
- `tests/infrastructure/persistence/sqlite/sqlite-persistence-corruption.test.ts`
- `tests/infrastructure/persistence/sqlite/sqlite-repositories.test.ts`
- `tests/integration/application-workflow.test.ts`
- `tests/integration/sqlite-application-workflow.test.ts`

### @ogwusearch/engineering-dashboard

- **Category:** Application / project
- **Directory:** `projects/engineering-dashboard`
- **Responsibility:** Not documented; engineering review required.
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 4
- **Public API / exports:** Not established from package metadata.

**Dependencies**

- `@ogwusearch/solar-engine` — dependencies: workspace:*

**Test inventory**

- No matching test files detected.

### @ogwusearch/engineering-observability

- **Category:** Application / project
- **Directory:** `projects/engineering-observability`
- **Responsibility:** Not documented; engineering review required.
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 10
- **Public API / exports:** Not established from package metadata.

**Dependencies**

- `@ogwusearch/engineering-telemetry` — dependencies: workspace:*
- `@ogwusearch/engineering-types` — dependencies: workspace:*
- `react` — dependencies: ^19.0.0
- `react-dom` — dependencies: ^19.0.0

**Test inventory**

- No matching test files detected.

### ogwusearch-labs

- **Category:** Application / project
- **Directory:** `projects/ogswebapp`
- **Responsibility:** The official portfolio website for **Ogwusearch**, showcasing software engineering, AI systems, electronics, and engineering projects.
- **Observed implementation status:** Source present — implementation not independently verified
- **Source files detected:** 49
- **Public API / exports:** Not established from package metadata.

**Dependencies**

- `lucide-react` — dependencies: ^1.47.0
- `react` — dependencies: ^19.2.8
- `react-dom` — dependencies: ^19.2.8
- `react-router-dom` — dependencies: ^7.18.4

**Test inventory**

- No matching test files detected.

## 7. Proposed engineering ownership and verification

| Verification area | Required evidence | Approval status |
|---|---|---|
| Architecture | Responsibility, boundaries, dependency direction | Pending |
| Domain model | Entities, value objects, invariants and contracts | Pending |
| Engineering correctness | Formula definitions, units, reference calculations and constraints | Pending |
| Public API | Stable exports, documented inputs and outputs | Pending |
| Tests | Unit, integration, boundary and failure-path coverage | Pending |
| Consumers | Verified dependency graph and integration contracts | Pending |
| Documentation | README, design decisions and usage examples | Pending |
| Release readiness | Versioning, build, compatibility and approval evidence | Pending |

## 8. Known limitations of this generated inventory

- Discovery is limited to immediate child directories of `packages/` and `projects/` that contain `package.json`.
- Dependencies are inferred from declared package metadata, not runtime imports or dynamic loading.
- Public API discovery uses package `exports` or common index-file locations; it does not prove API completeness.
- Test discovery uses conventional TypeScript test filename patterns; other test formats may be missed.
- Responsibility text is extracted from a README or package description and requires human confirmation.
- No tests, builds, typechecks, engineering calculations, or runtime checks were executed.
- No proposed engine name is treated as implemented unless repository evidence is discovered.

## 9. Registry approval record

- Engineering owner: **Pending confirmation**
- Reviewer: **Pending**
- Approval date: **Pending**
- Approved registry revision: **None**

Do not change the registry status to Approved until the engineering owner has reviewed the evidence and accepted the inventory.
