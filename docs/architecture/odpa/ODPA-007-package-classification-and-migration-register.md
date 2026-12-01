# ODPA-007 — Existing Package Classification and Migration Register

**Status:** Draft — Not Approved
**Version:** 0.1.0
**Document ID:** ODPA-007
**Audit basis:** Initial repository and package manifest audit

## 1. Purpose

This register records the existing reusable packages, their proposed
domain classifications, audit findings, and any future migration work.

It is the tracking document for controlled ODPA adoption.

## 2. Register rules

- Classification does not authorize migration.
- Proposed domain ownership requires review.
- Unknown information must remain marked as unknown.
- Package moves and renames require explicit approval.
- Existing Git history must be preserved.
- Uncommitted changes and backups must not be discarded.
- Every migration must have verification evidence.
- Register updates must reflect actual repository state.

## 3. Classification status definitions

| Status | Meaning |
|---|---|
| NOT_AUDITED | No meaningful package audit completed |
| AUDIT_IN_PROGRESS | Package investigation is underway |
| CLASSIFIED | Initial domain classification recorded |
| MIGRATION_PROPOSED | A specific migration proposal exists |
| AWAITING_APPROVAL | Proposal awaits formal decision |
| APPROVED | Migration has explicit approval |
| MIGRATION_IN_PROGRESS | Approved migration is underway |
| VERIFIED | Migration checks have passed |
| COMPLETED | Migration is accepted and recorded |
| BLOCKED | A known issue prevents progress |
| EXEMPT | Explicitly exempted through a recorded decision |

A CLASSIFIED entry is not equivalent to APPROVED.

## 4. Initial reusable package inventory

The following classifications are proposals based on the initial
manifest descriptions, declared workspace dependencies, and
source entry-point inventory.

| Package | Proposed domain | Initial status | Audit note |
|---|---|---|---|
| auth | Platform / Identity | CLASSIFIED | Private package; public contract review needed |
| authorization | Platform / Access Control | CLASSIFIED | Private package; public contract review needed |
| battery-engine | Energy | CLASSIFIED | Battery sizing engine |
| circuit-engine | Electrical | CLASSIFIED | Linear DC analysis and circuit validation |
| electrical-engine | Electrical | AUDIT_IN_PROGRESS | Description and exports missing |
| engineering-core | Foundation | CLASSIFIED | Calculation lifecycle and trace infrastructure |
| engineering-telemetry | Platform / Observability | CLASSIFIED | Framework-free telemetry infrastructure |
| engineering-tools | Engineering Tooling | AUDIT_IN_PROGRESS | Description missing; inspect actual responsibilities |
| engineering-types | Foundation | CLASSIFIED | Shared engineering contracts |
| engineering-units | Foundation | CLASSIFIED | Physical units and conversion infrastructure |
| engineering-validation | Foundation | CLASSIFIED | Reusable validation infrastructure |
| load-engine | Energy / Electrical | AUDIT_IN_PROGRESS | Domain ownership needs confirmation |
| solar-engine | Energy | CLASSIFIED | Solar engineering calculations and validation |

These are initial classifications only. Source-level imports,
consumer usage, tests, build behavior, and domain ownership still
require package-level verification.

## 5. Initial application and project inventory

Applications and projects are not automatically reusable packages.

| Project | Initial classification | Observation |
|---|---|---|
| SolarAudit | Application / Engineering project | Consumes engineering-types, load-engine, and solar-engine |
| engineering-observability | Application / Observability project | Consumes engineering-telemetry and engineering-types |
| ogswebapp | Application / Portfolio website | React and Vite application |
| engineering-dashboard | Unresolved project state | Tracked files are deleted in the observed working tree |

The engineering-dashboard entry is BLOCKED pending investigation
of the existing working-tree deletion. This register does not
interpret that deletion as an approved retirement.

## 6. Observed foundation dependency relationships

The initial package manifest audit recorded:

| Consumer | Declared dependencies |
|---|---|
| engineering-units | engineering-types |
| engineering-validation | engineering-types |
| engineering-core | engineering-types, engineering-units, engineering-validation |
| battery-engine | engineering-core, engineering-types, engineering-units, engineering-validation |
| circuit-engine | engineering-core, engineering-types, engineering-units, engineering-validation |
| load-engine | engineering-core, engineering-types, engineering-units, engineering-validation |
| solar-engine | battery-engine, engineering-core, engineering-types, engineering-units, engineering-validation |

These relationships are based on declared manifest dependencies.
They do not constitute a complete source-level dependency graph.

## 7. Initial manifest findings

| Package | Finding | Required follow-up |
|---|---|---|
| electrical-engine | Missing description and exports | Inspect source API and intended consumers |
| engineering-tools | Missing description | Establish actual package responsibility |
| auth | Private with dist entry points | Confirm intended consumption and API policy |
| authorization | Private with dist entry points | Confirm intended consumption and API policy |

The package manifests also show differences in TypeScript and Vitest
versions. These differences must be assessed before any workspace-wide
tooling standardization.

## 8. Migration controls

Every migration proposal must include:

1. Package and current location.
2. Proposed domain and target location, if applicable.
3. Reason for the change.
4. Current consumers.
5. Dependency impact.
6. Public API impact.
7. Git history preservation approach.
8. Backup and rollback approach.
9. Test and build plan.
10. Acceptance criteria.
11. Approval record.

No migration should begin without an approved proposal.

## 9. Repository protection baseline

The initial audit observed an existing dirty working tree, including:

- Modified circuit-engine source, tests, manifest, and README.
- Modified electrical-engine documentation.
- Modified SolarAudit SQLite persistence implementation and tests.
- Deleted tracked engineering-dashboard files.
- Deleted tracked inspection files.
- Untracked backups and additional implementation files.

These changes predate this ODPA documentation operation and must
be preserved.

The initial audit also observed:

- Repository branch: `main`.
- HEAD at audit time: `7ecd97e`.
- Workspace package globs: `packages/*` and `projects/*`.
- pnpm version declared by the root manifest: `10.0.0`.

These are audit-time observations, not guarantees of the current
repository state.

## 10. Migration completion criteria

A migration is complete only when:

- The approved target architecture is implemented.
- Consumers use supported contracts.
- No prohibited dependency remains.
- Required tests and builds pass.
- Git history and relevant work are preserved.
- Documentation is updated.
- Verification evidence is recorded.
- The register status is updated to COMPLETED.

## 11. Current overall status

**ODPA establishment: Draft documentation baseline.**

**Package migration: Not authorized.**

**Package renaming: Not authorized.**

**Domain classification: Initial proposals pending review.**
---

## Classification and migration status clarification

**Review marker:** ODPA-REVIEW-CORRECTIONS-20261201
**Status:** Draft clarification — Not Approved

Classification and migration are separate lifecycle dimensions.
They must not share one status field.

### Classification status

Use the following classification statuses:

| Status | Meaning |
|---|---|
| NOT_AUDITED | No meaningful package audit completed |
| AUDIT_IN_PROGRESS | Package investigation is underway |
| PROVISIONALLY_CLASSIFIED | Initial proposed domain recorded |
| CLASSIFICATION_REVIEWED | Evidence and ownership reviewed |
| CLASSIFICATION_APPROVED | Domain ownership explicitly approved |
| BLOCKED | Classification cannot proceed |
| EXEMPT | Explicitly excluded with recorded rationale |

### Migration status

Use a separate migration status:

| Status | Meaning |
|---|---|
| NOT_PROPOSED | No migration proposal exists |
| PROPOSED | A specific migration proposal exists |
| AWAITING_APPROVAL | Proposal awaits explicit approval |
| APPROVED | Migration has explicit authorization |
| IN_PROGRESS | Approved migration is underway |
| VERIFIED | Required migration verification passed |
| COMPLETED | Migration is accepted and recorded |
| BLOCKED | Migration cannot proceed |
| NOT_REQUIRED | No migration is required |

A package may be classified without being approved
for migration.

CLASSIFICATION_APPROVED does not authorize migration.

Migration approval must identify the exact package,
scope, target, implementation plan, and verification
requirements.

### Project audit and lifecycle distinction

Project audit condition and project lifecycle are
separate concerns.

A project with deleted tracked files in the working
tree must be marked as requiring investigation.

Observed deletion is not evidence of approved retirement,
decommissioning, or archival.

The register must preserve the distinction between:

- Repository working-tree condition.
- Project audit condition.
- Project lifecycle decision.

### Dependency inventory completeness

The reusable-package dependency inventory must include
all 13 packages discovered during the recorded audit.

It must include packages with no internal dependencies
and the observed relationship:

- `engineering-tools` → `engineering-types`

Application and project dependencies must be maintained
as a separate inventory.

All dependency observations must identify their source
and must not be represented as a complete source-level
dependency graph without source inspection.

### Classification evidence

A classification record should identify:

- Package directory and manifest identity.
- Proposed primary domain.
- Responsibility and boundary.
- Declared dependencies.
- Public entrypoints and exports.
- Relevant consumers.
- Tests and verification evidence.
- Unresolved questions.
- Review status.

Unknown information must remain explicitly unresolved.

---

## Review clarification — independent governance status dimensions

**Review marker:** ODPA-PHASE-2-1-CORRECTIONS
**Status:** Draft clarification — Not Approved

Package classification, migration authorization, project audit, and
project lifecycle are separate governance dimensions. They must not be
represented by one shared status field.

### Package classification status

Use the following classification states:

| Status | Meaning |
|---|---|
| `NOT_AUDITED` | No package-level classification audit has been completed. |
| `AUDIT_IN_PROGRESS` | Evidence collection and classification review are underway. |
| `PROVISIONALLY_CLASSIFIED` | A tentative owner and domain have been proposed. |
| `CLASSIFICATION_REVIEWED` | The proposed classification has undergone review but is not approved. |
| `CLASSIFICATION_APPROVED` | The classification has been formally approved. |
| `BLOCKED` | Classification cannot proceed because of an identified blocker. |
| `EXEMPT` | An approved decision records why normal classification does not apply. |

### Migration status

Use the following migration states independently:

| Status | Meaning |
|---|---|
| `NOT_PROPOSED` | No migration proposal exists. |
| `PROPOSED` | A migration proposal has been documented. |
| `AWAITING_APPROVAL` | The proposal is awaiting the required authorization. |
| `APPROVED` | The migration proposal has been authorized. |
| `IN_PROGRESS` | An approved migration is being implemented. |
| `VERIFIED` | Migration changes have passed their required verification. |
| `COMPLETED` | The approved migration has been completed and recorded. |
| `BLOCKED` | An identified blocker prevents migration progress. |
| `NOT_REQUIRED` | An explicit review has determined that migration is unnecessary. |

`CLASSIFICATION_APPROVED` does not authorize migration. Migration must
have its own proposal, approval, implementation record, and verification.

No package may be renamed, moved, split, merged, or otherwise migrated
solely because it has received a provisional or approved classification.

### Project audit status and project lifecycle

Project audit status records the state of evidence collection and
review. Project lifecycle records the project's actual operational or
development state.

These must be recorded separately.

A missing manifest, deleted tracked file, or incomplete project
directory is an audit observation requiring investigation. It is not,
by itself, authorization to retire, archive, delete, or migrate a
project.

Where tracked files have been deleted, record the observed repository
state and the required investigation. Do not infer an approved
retirement decision from the deletion.

### Classification evidence

Each package classification record must include:

- Package identity and manifest location.
- Proposed primary owning domain.
- Package purpose and responsibility.
- Relevant public contracts and exported capabilities.
- Declared internal dependencies.
- Relevant source-level dependency evidence, where inspected.
- Known consumers and project relationships.
- Unresolved ownership or boundary questions.
- Classification rationale and review status.

Manifest evidence alone is insufficient to establish complete package
ownership or the full dependency graph.

### Register interpretation

The package inventory is an audit and governance register. It is not
permission to execute package migrations.

All classifications remain provisional until the required review and
approval are recorded. All migrations remain unauthorized until their
own explicit approval is recorded.
