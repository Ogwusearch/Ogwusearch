# ODPA-003 — Domain Dependency Rules

**Status:** Draft — Not Approved
**Version:** 0.1.0
**Document ID:** ODPA-003

## 1. Purpose

This standard defines allowed dependency direction, cross-domain
integration, and prohibited coupling across Ogwusearch packages.

## 2. Core rule

A package may depend only on an explicitly declared and architecturally
permitted dependency.

Dependency direction must follow ownership and abstraction boundaries.

## 3. Dependency classifications

| Classification | Meaning |
|---|---|
| ALLOWED | Dependency is permitted under the architecture |
| CONTRACT_REQUIRED | Integration requires an approved public contract |
| RESTRICTED | Dependency requires documented justification and review |
| PROHIBITED | Dependency is not permitted |

## 4. Foundation dependency rules

Foundation packages provide lower-level capabilities.

They must not depend on:

- Applications.
- User-interface projects.
- Domain engines.
- Deployment-specific application implementations.

Foundation packages may depend on other foundation packages only
when the dependency direction is justified and does not introduce
cycles.

## 5. Domain package rules

Domain packages may consume approved foundation packages.

Cross-domain dependencies require:

- A defined integration need.
- A documented public contract.
- A clear dependency direction.
- An identified owner for shared behavior.
- Tests covering the integration.

A domain must not import another domain's private source files.

## 6. Application dependency rules

Applications may compose multiple domain and platform packages.

Reusable packages must not import application code.

Application-specific adapters must remain within the application
unless an independently reusable capability has been approved
for extraction.

## 7. Platform dependency rules

Platform capabilities may provide shared services and contracts.

Platform packages must not absorb domain-specific engineering
calculations or become a dependency shortcut between unrelated
domains.

## 8. Prohibited dependency patterns

The following are prohibited:

- Circular package dependencies.
- Imports from another package's `src` directory.
- Imports from another package's private internal modules.
- Dependencies on application implementation code.
- Hidden runtime dependencies.
- Undocumented direct database coupling.
- Duplicated authoritative business or engineering rules.
- Dependency cycles disguised through type-only imports.

Type-only imports still create architectural coupling and must be
reviewed.

## 9. Dependency declaration

Dependencies must be declared in the consuming package manifest.

Workspace dependencies must use the repository's approved workspace
dependency convention.

Undeclared reliance on transitive dependencies is prohibited.

## 10. Current observed relationships

The initial manifest audit identified these relationships:

| Consumer | Declared workspace dependencies |
|---|---|
| engineering-units | engineering-types |
| engineering-validation | engineering-types |
| engineering-core | engineering-types, engineering-units, engineering-validation |
| battery-engine | engineering-core, engineering-types, engineering-units, engineering-validation |
| circuit-engine | engineering-core, engineering-types, engineering-units, engineering-validation |
| load-engine | engineering-core, engineering-types, engineering-units, engineering-validation |
| solar-engine | battery-engine, engineering-core, engineering-types, engineering-units, engineering-validation |
| SolarAudit | engineering-types, load-engine, solar-engine |
| engineering-observability | engineering-telemetry, engineering-types |

These are manifest observations, not a complete source-level dependency
graph. Actual imports and runtime behavior require verification.

## 11. Dependency review

Every proposed dependency change must include:

1. Consumer and provider package.
2. Architectural reason.
3. Public contract used.
4. Dependency direction.
5. Cycle assessment.
6. Test impact.
7. Approval status.

## 12. Acceptance criteria

A dependency graph is acceptable when dependencies are declared,
directionally valid, cycle-free, contract-based, and supported by
verification evidence.
---

## Dependency inventory and platform direction clarification

**Review marker:** ODPA-REVIEW-CORRECTIONS-20261201
**Status:** Draft clarification — Not Approved

### Platform dependency direction

Platform packages may consume approved foundation packages
and contracts.

Platform packages must not depend on application
implementations.

Platform packages must not contain domain-specific
engineering calculations or bypass domain ownership.

A platform-to-domain dependency requires a documented
architecture decision, explicit ownership, an intentional
public contract, and approval.

### Dependency inventory completeness

The observed package dependency inventory must include
every discovered reusable package, including packages
with no declared internal workspace dependencies.

The inventory must include the observed relationship:

- `engineering-tools` → `engineering-types`

The inventory must distinguish:

1. Declared package dependencies.
2. Project-to-package dependencies.
3. Source-level imports.
4. Runtime dependencies.
5. Development and test dependencies.

Manifest observations must not be represented as a
complete source-level dependency graph.

Project dependencies must be recorded separately from
reusable-package dependencies.

### Evidence qualification

Every dependency inventory must identify its audit date,
repository revision, and inspection method.

An absent manifest dependency does not prove the absence
of source-level coupling.

---

## Review clarification — platform direction and dependency evidence

**Review marker:** ODPA-PHASE-2-1-CORRECTIONS
**Status:** Draft clarification — Not Approved

### Platform dependency direction

Platform packages may consume approved foundation contracts. They must
not depend on application implementations or take ownership of
domain-specific calculations and business rules.

A platform-to-domain dependency requires an explicit architecture
decision. That decision must identify the owning domain, the consumed
contract, the reason for the dependency, and the permitted direction.

### Dependency inventory completeness

The package dependency register must include every in-repository
package, including packages with no observed internal package
dependencies.

The initial manifest inspection identified the following 13 package
directories:

- auth
- authorization
- battery-engine
- circuit-engine
- electrical-engine
- engineering-core
- engineering-telemetry
- engineering-tools
- engineering-types
- engineering-units
- engineering-validation
- load-engine
- solar-engine

The initial manifest observations include the following relationship,
which must be represented in the dependency inventory:

- engineering-tools → engineering-types

The inventory must not omit a package merely because it has no observed
internal dependency.

### Evidence categories

Dependency evidence must distinguish at least:

1. Runtime package dependencies declared in manifests.
2. Development-only dependencies.
3. Test-only dependencies.
4. Project-to-package dependencies.
5. Source-level imports and references.
6. Build-time and generated-code dependencies.
7. Runtime or dynamically resolved dependencies not visible in ordinary
   static manifest inspection.

A manifest inventory is evidence of declared manifest relationships.
It is not proof of the complete source-level or runtime dependency
graph.

Each inventory entry must identify its evidence source and inspection
scope. Unverified relationships must remain marked as unverified rather
than being presented as confirmed dependencies.
