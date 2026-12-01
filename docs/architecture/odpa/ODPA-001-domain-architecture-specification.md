# ODPA-001 — Domain Architecture Specification

**Status:** Draft — Not Approved
**Version:** 0.1.0
**Document ID:** ODPA-001
**Parent standard:** Ogwusearch Domain Package Architecture

## 1. Purpose

This specification defines the domain-oriented architecture used to
organize reusable packages in the Ogwusearch engineering workspace.

It establishes domain ownership, package boundaries, application
relationships, and the principles governing future architectural
growth.

## 2. Architectural objectives

The architecture must:

- Keep domain-specific behavior within its owning domain.
- Separate shared foundations from domain implementations.
- Make dependencies explicit and reviewable.
- Support independent package testing and evolution.
- Prevent circular dependencies and uncontrolled coupling.
- Preserve stable contracts between packages.
- Support multiple applications consuming shared capabilities.
- Allow domain growth without requiring unrelated package changes.

## 3. Architectural model

The proposed architecture consists of four conceptual levels.

### 3.1 Foundation

Provides reusable, domain-neutral or cross-domain capabilities.

Examples include:

- Shared types and contracts.
- Unit and quantity infrastructure.
- Validation primitives.
- Calculation lifecycle and trace infrastructure.

Foundation packages must not depend on higher-level domain engines.

### 3.2 Domain packages

Contain domain-owned models, rules, calculations, validation,
and services.

Examples include electrical and energy engineering packages.

A domain package may depend on approved foundation packages and
approved lower-level domain contracts.

### 3.3 Platform capabilities

Provide cross-cutting capabilities such as identity, access control,
telemetry, and operational infrastructure.

Platform packages must not become a place for unrelated business
or engineering-domain logic.

### 3.4 Applications and projects

Applications compose packages to deliver user-facing or operational
capabilities.

Applications may depend on reusable packages. Reusable packages
must not depend on a specific application.

## 4. Proposed domain taxonomy

The following taxonomy is an initial proposal, not a finalized
package allocation.

| Domain | Responsibility |
|---|---|
| Foundation | Shared engineering contracts and infrastructure |
| Engineering | Cross-domain engineering workflows and capabilities |
| Electrical | Circuit and electrical-system analysis |
| Electronics | Electronic-system design and analysis |
| Energy | Energy systems, storage, generation, and load analysis |
| Mechanical | Mechanical engineering capabilities |
| Software | General software engineering capabilities |
| Artificial Intelligence | AI models, orchestration, and engineering workflows |
| Data | Data processing, persistence contracts, and data services |
| Platform | Identity, authorization, telemetry, and platform services |

A domain may contain multiple packages. A package must have one
primary owning domain, even if it serves multiple consumers.

The taxonomy may be refined through recorded architecture decisions.

## 5. Domain ownership

Each package must have:

- One primary domain.
- A defined responsibility.
- A documented boundary.
- Declared dependencies.
- A defined public API.
- A verification strategy.
- An identified lifecycle status.

Shared consumption does not imply shared ownership.

A package must not acquire unrelated responsibilities merely because
another domain needs its functionality.

## 6. Package and application boundaries

Reusable packages own reusable capabilities and contracts.

Applications own:

- User workflows.
- Application composition.
- User-interface concerns.
- Application-specific configuration.
- Deployment-specific integration.
- Application-specific persistence adapters where appropriate.

Applications consume reusable packages through their public contracts.

A reusable package must not import application implementation files.

## 7. Domain interaction

Domains should communicate through:

1. Approved public package APIs.
2. Explicit shared contracts.
3. Versioned integration interfaces where necessary.

Direct access to another package's private implementation is prohibited.

Cross-domain behavior must have a clear owning domain. Shared
functionality should be extracted only when its responsibility and
independent lifecycle are justified.

## 8. Architectural constraints

- No circular package dependencies.
- No application-to-foundation dependency inversion.
- No undocumented cross-domain imports.
- No hidden dependency on another package's source directory.
- No duplicate ownership of authoritative domain rules.
- No unapproved package relocation or renaming.
- No implicit public API created by internal file layout.

## 9. Architecture decisions

Material changes must record:

- Decision identifier.
- Context and problem.
- Options considered.
- Selected approach.
- Consequences and trade-offs.
- Affected packages.
- Approval status.

## 10. Acceptance criteria

The architecture baseline is acceptable when:

- Every existing package has a recorded classification or explicit
  unresolved status.
- Domain responsibilities are documented.
- Dependency direction is defined.
- Application and reusable-package boundaries are clear.
- Public contract requirements are defined.
- Migration controls are established.
- Unresolved decisions remain visible.

## 11. Current status

This document proposes the architecture. It does not approve any
existing package migration or package restructuring.
---

## Architecture review clarification — 2026-12-01

**Review marker:** ODPA-REVIEW-CORRECTIONS-20261201
**Status:** Draft clarification — Not Approved

This clarification supplements the proposed architecture.
It does not approve package migration or change existing
package classifications.

### Foundation dependency direction

Foundation packages may depend on other approved foundation
packages where the dependency is justified, explicit, and
acyclic.

Foundation packages must not depend on domain packages,
platform implementations, or applications.

### Domain dependency direction

Domain packages may depend on approved foundation packages.

A dependency on another domain package requires:

- A documented reason for the dependency.
- An identified owning domain for each capability.
- An intentional public contract.
- An explicit dependency declaration.
- Contract and integration verification.
- Review of the resulting dependency direction.

A domain package must not depend on an application's
implementation.

### Platform dependency direction

Platform capabilities may consume approved foundation
contracts and capabilities.

Platform packages must not depend on application
implementations.

Platform packages must not absorb domain-specific
engineering calculations or become an indirect route
for bypassing domain ownership.

Dependencies between platform and domain packages require
a documented architecture decision and explicit approval.

### Application dependency direction

Applications may compose approved foundation, platform,
and domain packages through their supported public APIs.

Applications own application-specific integration and
must not become dependencies of reusable packages.

### Clarification of application and foundation constraints

The prohibition on dependency inversion concerns
higher-level implementation dependencies flowing into
foundation packages.

It does not prohibit applications from consuming
approved foundation packages.

### Taxonomy and ownership

The proposed domain taxonomy is a classification framework,
not proof that a package has been correctly classified.

Each package retains one primary owning domain.
Cross-domain consumption does not create shared ownership.

Unresolved ownership must remain explicitly unresolved
until supported by package-level evidence and an architecture
decision.

---

## Review clarification — dependency direction and domain ownership

**Review marker:** ODPA-PHASE-2-1-CORRECTIONS
**Status:** Draft clarification — Not Approved

This section clarifies dependency direction and ownership boundaries.
Where earlier draft wording conflicts with this clarification, the
conflict must be resolved during formal document review. This section
does not independently approve the architecture.

### Foundation dependency direction

Foundation packages provide shared technical capabilities and contracts.

- A foundation package may depend on another approved foundation package
  when the dependency is necessary and explicitly declared.
- Foundation dependencies must remain acyclic.
- Foundation packages must not depend on domain packages, platform
  implementations, or application projects.
- A foundation package must not absorb domain-specific business rules
  merely because multiple domains use those rules.

### Domain package dependency direction

Domain packages own domain-specific models, rules, calculations,
validation, and services.

- A domain package may depend on approved foundation contracts.
- A domain package may depend on another domain package only where the
  dependency is justified by an explicit domain relationship and
  permitted by the approved dependency rules.
- Cross-domain dependencies must not be introduced solely for
  implementation convenience.
- The owning domain and the consumed contract must be identifiable.
- A dependency requiring a new cross-domain boundary must be documented
  and reviewed before implementation.

### Platform capability dependency direction

Platform capabilities provide cross-cutting infrastructure such as
identity, access control, telemetry, and operational services.

- Platform capabilities may consume approved foundation contracts.
- Platform capabilities must not depend on application implementations.
- Platform capabilities must not absorb domain-owned engineering
  calculations or domain business rules.
- A platform-to-domain dependency requires an explicit architecture
  decision documenting ownership, direction, and the contract involved.
- A platform package must not become an unrestricted shared dependency
  layer for unrelated domain implementations.

### Application dependency direction

Applications compose approved reusable packages to deliver user-facing
or operational workflows.

Applications may depend on approved foundation, domain, and platform
packages, subject to their published contracts and dependency rules.

The prohibition on application-to-foundation dependency inversion means
that foundation packages must not depend on application implementations.
It does not prohibit applications from consuming approved foundation
packages.

### Provisional domain taxonomy

The domain taxonomy is an architectural classification aid, not evidence
that an existing package has been correctly classified.

In particular:

- Foundation identifies shared technical capabilities.
- Engineering identifies capabilities that coordinate or support
  cross-domain engineering workflows.
- Electrical, Electronics, Energy, and Mechanical identify distinct
  domain ownership areas.
- Platform identifies cross-cutting infrastructure.
- Applications and projects compose capabilities and do not establish
  reusable package ownership by themselves.

Existing package classification remains provisional until package-level
evidence has been inspected and the classification has been reviewed
and approved through the applicable governance process.
