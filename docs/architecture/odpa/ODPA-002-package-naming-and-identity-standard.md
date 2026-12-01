# ODPA-002 — Package Naming and Identity Standard

**Status:** Draft — Not Approved
**Version:** 0.1.0
**Document ID:** ODPA-002

## 1. Purpose

This standard defines package naming, identity, metadata, and lifecycle
requirements for reusable Ogwusearch packages.

## 2. Naming convention

The proposed package naming convention is:

`@ogwusearch/<package-name>`

The package name must:

- Use the `@ogwusearch` scope.
- Use lowercase characters.
- Use kebab-case for multiword names.
- Express the package's primary responsibility.
- Remain stable after adoption.
- Avoid unnecessary organizational or implementation labels.

Examples:

- `@ogwusearch/engineering-types`
- `@ogwusearch/circuit-engine`
- `@ogwusearch/solar-engine`
- `@ogwusearch/engineering-telemetry`

These examples illustrate the naming convention and do not imply
approval of a package's current architecture.

## 3. Package identity

Every reusable package must define:

| Field | Requirement |
|---|---|
| name | Required, unique package identity |
| version | Required semantic version |
| description | Required responsibility statement |
| private | Explicit publication/intended-consumption setting |
| main | Runtime entry point where applicable |
| types | Type declaration entry point where applicable |
| exports | Explicit public entry points |
| dependencies | Declared runtime package dependencies |
| peerDependencies | Explicit host-provided dependencies where needed |

The exact metadata requirements may vary for internal-only packages,
but omissions must be intentional and documented.

## 4. Description standard

A package description must explain:

- What capability the package owns.
- Its principal responsibility.
- Its intended architectural role.

Descriptions must not claim capabilities that are not implemented.

Avoid vague descriptions such as "shared utilities" without a defined
scope.

## 5. Versioning

Semantic versioning is the proposed versioning policy:

- MAJOR: incompatible public contract changes.
- MINOR: backward-compatible public functionality.
- PATCH: backward-compatible fixes.

A package must not use a version increment to conceal a breaking
change or undocumented API modification.


## 6. Private and public packages

The `private` field controls package publication protection.
It does not determine whether a package is reusable within the
workspace or whether it exposes a public API.

- `private: true` prevents publication through npm.
- `private: false` does not by itself authorize publication.
- Workspace consumption and external publication are separate concerns.
- Every reusable package must document its intended consumers.
- Packages intended for external publication require an explicit
  publication, access, and compatibility policy.

A package's publication setting must not be used as a substitute
for documenting its API visibility or architectural ownership.

## 7. Lifecycle states

The proposed package lifecycle is:

| State | Meaning |
|---|---|
| PROPOSED | Package concept submitted for review |
| EXPERIMENTAL | Under active evaluation; contracts may change |
| ACTIVE | Approved for normal use |
| DEPRECATED | Replacement or retirement has been announced |
| ARCHIVED | No longer maintained for normal use |

Lifecycle transitions must be documented.

A package must not be marked ACTIVE solely because its directory
or manifest exists.

## 8. Renaming and identity changes

Package renaming requires:

- A documented reason.
- Consumer inventory.
- Dependency impact assessment.
- Compatibility or migration plan.
- Lockfile and workspace impact assessment.
- Review and approval.
- Verification evidence.

No package should be renamed as part of an unrelated cleanup.

## 9. Acceptance criteria

A package identity is compliant when its name, description,
versioning, privacy setting, entry points, and lifecycle are
intentional, documented, and reviewable.
---

## Package publication and workspace-consumption clarification

**Review marker:** ODPA-REVIEW-CORRECTIONS-20261201
**Status:** Draft clarification — Not Approved

The npm package.json `private` field and workspace
consumption policy represent related but distinct concerns.

- `private: true` prevents the package from being published
  through npm.
- `private: false` does not itself authorize publication.
- A private package may still be consumed by other packages
  inside the same workspace.
- Workspace consumption does not establish that a package
  has a supported external public API.
- Publication authorization, registry access, and release
  procedures remain separate governance decisions.

The `private` field must accurately reflect the package's
publication policy.

It must not be used as the sole indicator of package
architecture, API maturity, or workspace-consumption rights.

---

## Review clarification — package privacy and workspace consumption

**Review marker:** ODPA-PHASE-2-1-CORRECTIONS
**Status:** Draft clarification — Not Approved

The npm package manifest field `private` controls publication
eligibility. It does not, by itself, define whether a package may be
consumed by another package inside the same workspace.

- `private: true` prevents accidental publication to a package registry.
- A private workspace package may still be consumed by other workspace
  packages through the repository's package-manager configuration.
- `private: false` does not constitute approval to publish a package.
- Registry publication requires separate authorization and must follow
  the repository's release and ownership controls.
- Workspace consumption, external publication, and supported public API
  availability are separate decisions.

A package may therefore be reusable inside the repository without being
approved for external publication or external API support.

Package identity, publication policy, workspace linking, and API support
must be recorded as distinct properties rather than inferred from one
manifest field.
