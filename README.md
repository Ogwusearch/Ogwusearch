# ⚙️ OGWUSEARCH ENGINEERING

### Software Engineering × Electrical Engineering × AI

<p align="center">
  <strong>Build reliable engineering infrastructure first.</strong><br>
  Build deterministic engineering engines.<br>
  Build applications on top of them.<br>
  Connect AI to engineering infrastructure rather than replacing it.
</p>

---

## Overview

**Ogwusearch Engineering** is a software and engineering workspace for reusable engineering infrastructure, domain calculation engines, technical applications, and AI-assisted engineering workflows.

The central architectural principle is:

> **Engineering contracts and reusable infrastructure support domain engines; applications and services consume those engines. AI orchestrates engineering tools but does not replace their calculations.**

Engineering behavior should remain deterministic, unit-aware, validated, traceable, testable, and independently reviewable. Engineering mathematics should not be duplicated inside user interfaces, API handlers, databases, or AI prompts.

The repository is a pnpm workspace containing foundation and domain packages alongside application and tooling projects. The inventory below describes what is present in the tracked repository; directory presence does not by itself establish production readiness or architecture approval.

## Contents

- [Quick start](#quick-start)
- [Architecture principles](#architecture-principles)
- [Workspace inventory](#workspace-inventory)
- [Workspace scripts](#workspace-scripts)
- [Solar Engineering Engine](#solar-engineering-engine)
- [Development and verification](#development-and-verification)
- [Engineering standards](#engineering-standards)
- [AI and MCP direction](#ai-and-mcp-direction)
- [Governance status](#governance-status)

---

## Quick start

### Requirements

- Node.js
- pnpm 10 (the root manifest declares `pnpm@10.0.0`)
- Git

Check the installed tools:

```bash
node --version
pnpm --version
git --version
```

Clone and install:

```bash
git clone https://github.com/Ogwusearch/Ogwusearch.git
cd Ogwusearch
pnpm install
```

### Root workspace commands

The root `package.json` currently declares these scripts:

| Command | Configured behavior |
| --- | --- |
| `pnpm build` | Runs TypeScript project build mode (`tsc -b`). |
| `pnpm typecheck` | Runs TypeScript project build mode with non-pretty output. |
| `pnpm test` | Runs recursive package builds where configured, then `vitest run`. |
| `pnpm test:watch` | Starts Vitest in watch mode. |

Use the configured scripts rather than assuming a command exists because a tool is installed as a dependency.

For the Solar Engine:

```bash
pnpm --filter @ogwusearch/solar-engine test
pnpm --filter @ogwusearch/solar-engine typecheck
pnpm --filter @ogwusearch/solar-engine build
```

These package scripts are declared in `packages/solar-engine/package.json`.

---

## Architecture principles

The intended separation of responsibilities is:

```text
Human / AI interaction
        |
        v
Applications and user workflows
        |
        v
Services and integration interfaces
        |
        v
Domain engineering packages
        |
        v
Reusable engineering infrastructure
```

This is an architectural direction, not a claim that every layer is fully implemented or that every package has been formally classified.

### Engineering calculation lifecycle

A typical engineering operation should make its inputs and outcomes inspectable:

```text
Input
  |
  v
Structural and domain validation
  |
  v
Calculation
  |
  v
Warnings and assumptions
  |
  v
Structured result
  |
  v
Trace and reporting
```

Responsibilities are divided between shared infrastructure and domain-specific packages. Each engine owns its domain rules and mathematics; reusable infrastructure should not absorb domain-specific calculations.

### Core engineering qualities

| Quality | Expected behavior |
| --- | --- |
| Deterministic | Equivalent valid inputs and assumptions produce repeatable results. |
| Unit-aware | Quantities and dimensions are explicit. |
| Validated | Invalid inputs are rejected before dependent calculations proceed. |
| Traceable | Relevant assumptions, warnings, and calculation context can be inspected. |
| Testable | Behavior can be verified independently of an application or AI layer. |
| Reviewable | Contracts, dependencies, and engineering decisions are documented. |

---

## Workspace inventory

The workspace configuration includes:

```yaml
packages:
  - "packages/*"
  - "projects/*"
```

### Package directories

The following 13 package directories are present in the inspected `packages/` tree:

| Package | Directory |
| --- | --- |
| `@ogwusearch/auth` | `packages/auth` |
| `@ogwusearch/authorization` | `packages/authorization` |
| `@ogwusearch/battery-engine` | `packages/battery-engine` |
| `@ogwusearch/circuit-engine` | `packages/circuit-engine` |
| `@ogwusearch/electrical-engine` | `packages/electrical-engine` |
| `@ogwusearch/engineering-core` | `packages/engineering-core` |
| `@ogwusearch/engineering-telemetry` | `packages/engineering-telemetry` |
| `@ogwusearch/engineering-tools` | `packages/engineering-tools` |
| `@ogwusearch/engineering-types` | `packages/engineering-types` |
| `@ogwusearch/engineering-units` | `packages/engineering-units` |
| `@ogwusearch/engineering-validation` | `packages/engineering-validation` |
| `@ogwusearch/load-engine` | `packages/load-engine` |
| `@ogwusearch/solar-engine` | `packages/solar-engine` |

Both `circuit-engine` and `electrical-engine` exist as package directories. Their presence should not be interpreted as a statement that either is production-ready.

### Project directories

The following five project directories are present in the inspected `projects/` tree:

- `projects/Engineering-Notes`
- `projects/SolarAudit`
- `projects/engineering-dashboard`
- `projects/engineering-observability`
- `projects/ogswebapp`

A directory is not necessarily a published workspace package. Project lifecycle, implementation completeness, and package status must be determined from the project itself rather than inferred from its name.

### Representative repository layout

```text
Ogwusearch/
├── package.json
├── pnpm-workspace.yaml
├── packages/
│   ├── auth/
│   ├── authorization/
│   ├── battery-engine/
│   ├── circuit-engine/
│   ├── electrical-engine/
│   ├── engineering-core/
│   ├── engineering-telemetry/
│   ├── engineering-tools/
│   ├── engineering-types/
│   ├── engineering-units/
│   ├── engineering-validation/
│   ├── load-engine/
│   └── solar-engine/
├── projects/
│   ├── Engineering-Notes/
│   ├── SolarAudit/
│   ├── engineering-dashboard/
│   ├── engineering-observability/
│   └── ogswebapp/
├── docs/
├── tools/
└── experiments/
```

The final three directory names are shown as workspace-level areas, not as an exhaustive listing of their current contents.

---

## Workspace scripts

The table below inventories the `build`, `typecheck`, `test`, and `test:watch` scripts declared in the root, package, project, and service manifests inspected for this audit. A dash means that the inspected manifest does not declare that script. Other scripts (such as `dev`, `lint`, and `preview`) are not included in this focused table.

| Workspace entry | Directory | build | typecheck | test | test:watch |
| --- | --- | --- | --- | --- | --- |
| Root workspace | `.` | Yes | Yes | Yes | Yes |
| auth | `packages/auth` | Yes | Yes | — | — |
| authorization | `packages/authorization` | Yes | Yes | — | — |
| battery-engine | `packages/battery-engine` | Yes | Yes | Yes | — |
| circuit-engine | `packages/circuit-engine` | Yes | Yes | Yes | — |
| electrical-engine | `packages/electrical-engine` | — | — | — | — |
| engineering-core | `packages/engineering-core` | Yes | Yes | Yes | Yes |
| engineering-telemetry | `packages/engineering-telemetry` | Yes | Yes | Yes | Yes |
| engineering-tools | `packages/engineering-tools` | Yes | Yes | — | — |
| engineering-types | `packages/engineering-types` | Yes | Yes | Yes | — |
| engineering-units | `packages/engineering-units` | Yes | Yes | Yes | — |
| engineering-validation | `packages/engineering-validation` | Yes | Yes | Yes | — |
| load-engine | `packages/load-engine` | Yes | Yes | Yes | — |
| solar-engine | `packages/solar-engine` | Yes | Yes | Yes | Yes |
| SolarAudit | `projects/SolarAudit` | Yes | Yes | Yes | Yes |
| engineering-dashboard | `projects/engineering-dashboard` | Yes | Yes | — | — |
| engineering-observability | `projects/engineering-observability` | Yes | Yes | — | — |
| ogswebapp | `projects/ogswebapp` | Yes | — | — | — |
| engineering-api | `services/engineering-api` | Yes | Yes | — | — |
| engineering-mcp | `services/engineering-mcp` | Yes | Yes | — | — |

These are manifest declarations, not proof that commands currently pass on every machine. The `ogswebapp` manifest declares `build` but does not declare a `typecheck` script; its build command runs TypeScript project build mode as part of the build.

### Manifest-declared internal dependencies

The package manifests declare these direct internal dependency relationships:

- `engineering-units` → `engineering-types`
- `engineering-validation` → `engineering-types`
- `engineering-core` → `engineering-types`, `engineering-units`, `engineering-validation`
- `battery-engine`, `circuit-engine`, and `load-engine` → `engineering-core`, `engineering-types`, `engineering-units`, `engineering-validation`
- `solar-engine` → `battery-engine`, `engineering-core`, `engineering-types`, `engineering-units`, `engineering-validation`
- `engineering-tools` → `engineering-types`

The inspected manifests for `auth`, `authorization`, `electrical-engine`, and `engineering-telemetry` declare no internal workspace-package dependencies.

These are manifest-level observations only. They do not establish the complete source-code dependency graph, runtime behavior, or approved architecture. Project-to-package dependencies are a separate inventory.

---

## Solar Engineering Engine

Package: `@ogwusearch/solar-engine`

Source root: `packages/solar-engine/src/`

The current source tree contains 17 module directories:

| Module | Area |
| --- | --- |
| `bom` | Bill of materials |
| `cable` | Cable sizing |
| `charge-controller` | Charge-controller calculations |
| `costing` | Project costing |
| `earthing` | Earthing calculations |
| `energy` | Energy calculations |
| `generator` | Generator sizing |
| `inverter` | Inverter calculations |
| `load` | Load calculations |
| `peak-demand` | Peak-demand calculations |
| `protection` | Protection calculations |
| `pv-array` | PV array calculations |
| `pv-sizing` | PV system sizing |
| `pv-string` | PV string calculations |
| `reports` | Engineering reports |
| `system-validation` | Cross-system validation |
| `voltage-drop` | Voltage-drop analysis |

Shared infrastructure is organized under `packages/solar-engine/src/shared/`. The inspected tree contains:

- `assumptions`
- `constants`
- `derating`
- `irradiance`
- `standards`
- `temperature`
- `warnings`

The module and shared directory names describe the source organization. They should not be read as a certification of engineering completeness, standards compliance, or production readiness.

### Solar Engine test inventory

The tracked Solar Engine tree contains **52 test files**:

- 49 module-level test files under module `__tests__` directories.
- 3 system integration test files under `tests/integration/`.

This is a source-tree count only. It is not a test execution result and does not state how many tests pass.

### Package entry points

The Solar Engine manifest declares:

- Package type: ESM (`"type": "module"`).
- Runtime entry point: `dist/index.js`.
- Type declaration entry point: `dist/index.d.ts`.
- Export map for the package root.
- Build, typecheck, test, and test-watch scripts.

The runtime artifact must exist after a successful build; the manifest declaration alone does not prove that a current build has been run.

---

## Development and verification

### Recommended local verification

From the repository root:

```bash
# Install workspace dependencies
pnpm install

# Run the configured workspace test script
pnpm test

# Run the configured root TypeScript check
pnpm typecheck

# Build the root TypeScript project
pnpm build
```

For the Solar Engine package:

```bash
pnpm --filter @ogwusearch/solar-engine test
pnpm --filter @ogwusearch/solar-engine typecheck
pnpm --filter @ogwusearch/solar-engine build
```

Run the relevant package checks when changing a specific package. A successful package-level check does not automatically establish that the full workspace passes.

### Test baseline reporting

Do not copy historical test totals into this README as if they were current. When recording a verified baseline, include:

- Date and commit SHA.
- Exact command executed.
- Test files and test cases reported by the runner.
- Passed, failed, skipped, and todo counts when provided.
- Process exit status.
- Runtime and tool versions where relevant.

No fresh test execution result is asserted in this document.

### Development workflow

Use a controlled engineering workflow:

```text
PLAN
  |
  v
DEFINE / REVIEW CONTRACT
  |
  v
IMPLEMENT
  |
  v
TEST
  |
  v
TYPECHECK
  |
  v
BUILD
  |
  v
REVIEW DEPENDENCIES AND DOCUMENTATION
  |
  v
APPROVE
```

Before changing a package:

1. Inspect its manifest, source tree, exports, and tests.
2. Read the relevant architecture and package documentation.
3. Identify the owning domain and contract boundaries.
4. Preserve existing behavior with regression tests.
5. Verify only the intended scope.
6. Document public API and dependency changes.

---

## Engineering standards

### Deterministic calculations

For defined inputs and assumptions, calculations should not depend on hidden mutable state, current time, randomness, network state, browser state, or database state unless the domain operation explicitly requires and models that dependency.

### Units and dimensions

Engineering quantities should carry explicit units and dimensions. Compatible conversions should be defined; incompatible conversions should fail explicitly.

### Validation

Validation should execute before dependent calculations, preserve useful field paths and issue details, and distinguish blocking errors from non-blocking warnings.

### Assumptions and traces

Engineering assumptions should be explicit and inspectable. Where applicable, calculation results should preserve relevant inputs, outputs, formula references, warnings, assumptions, and trace metadata.

### Testing

Engineering tests should cover normal behavior, boundaries, invalid inputs, failure paths, regression behavior, and integration contracts. Test counts alone do not establish engineering correctness.

---

## AI and MCP direction

AI is intended to interpret requests, select tools, orchestrate workflows, and explain structured results. Deterministic engineering packages remain responsible for engineering calculations.

A target integration flow is:

```text
Natural-language request
        |
        v
Request interpretation
        |
        v
Tool selection and validation
        |
        v
Service / MCP interface
        |
        v
Domain engineering package
        |
        v
Structured result
        |
        v
Explanation and documentation
```

The presence of an AI integration target does not imply that an MCP server or AI workflow is implemented or production-ready. Tool contracts should expose existing package behavior rather than reimplement engineering mathematics.

---

## Governance status

This README is an inventory and orientation document, not an approved architecture or package-governance standard. It does not establish package classifications, dependency policy, or authorization to rename, migrate, restructure, change dependencies, or delete workspace components. Those decisions require separately published, reviewed, and explicitly approved governance documentation.

---

## Long-term direction

Ogwusearch Engineering aims to provide reliable engineering infrastructure that can support:

- Reusable domain calculation engines.
- Engineering applications and technical tools.
- Engineering reporting and audit workflows.
- APIs and MCP interfaces.
- AI-assisted engineering workflows.
- Reproducible, reviewable engineering calculations.

The objective is not simply to build applications. It is to develop engineering infrastructure whose contracts, assumptions, calculations, and verification evidence can be inspected and trusted.

---

<p align="center">
  <strong>OGWUSEARCH ENGINEERING</strong><br>
  Software Engineering × Electrical Engineering × AI
</p>

<p align="center">
  <em>Engineering Infrastructure First.</em>
</p>
