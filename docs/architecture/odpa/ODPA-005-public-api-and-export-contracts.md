# ODPA-005 — Public API and Export Contracts

**Status:** Draft — Not Approved
**Version:** 0.1.0
**Document ID:** ODPA-005

## 1. Purpose

This standard defines how reusable packages expose supported
functionality and maintain compatibility with consumers.

## 2. Public API principle

A package's public API is an explicit contract.

Internal source files, directory names, helper functions, and
implementation details are not public contracts unless deliberately
exported and documented.

## 3. Entry points and exports

Every reusable package must identify its supported entry points.

The package manifest should declare explicit exports where
appropriate.

The root export (`.`) should represent the supported primary API.

Subpath exports must be intentional, documented, and independently
reviewed for compatibility implications.

Wildcard exports should be avoided when they expose uncontrolled
internal implementation.

## 4. Contract categories

Public contracts may include:

- Types and interfaces.
- Functions and services.
- Domain models.
- Validation results.
- Error types.
- Enumerations and constants.
- Events and integration contracts.
- Configuration structures.

Only supported and documented contracts should be exported.

## 5. Contract quality

Public APIs must document:

- Purpose.
- Input requirements.
- Output behavior.
- Failure behavior.
- Validation rules.
- Units and dimensions where relevant.
- Sign conventions where relevant.
- Assumptions and limitations.
- Compatibility expectations.

Engineering calculations must make units, assumptions, and
meaningful numerical constraints explicit.

## 6. Error contracts

Packages must define predictable failure behavior.

Where structured results are used, the success and failure shapes
must be documented.

Errors must not be silently converted into successful-looking
default values.

A consumer must be able to distinguish invalid input, unsupported
operations, and execution failures where those distinctions matter.

## 7. Compatibility

Backward-compatible changes should preserve existing documented
behavior.

Breaking changes require:

- A documented reason.
- Affected API inventory.
- Consumer impact assessment.
- Migration guidance.
- Appropriate major-version or equivalent compatibility handling.
- Tests proving the new contract.
- Approval before release.

## 8. Internal imports

Consumers must import through supported package entry points.

Direct imports from another package's `src`, `dist` internals,
or unexported modules are prohibited.

## 9. API documentation

The package README must identify its supported public API.

Complex APIs should have dedicated examples and contract documentation.

Documentation must reflect actual implementation; planned capabilities
must be marked as planned rather than available.

## 10. API review checklist

Before approving a public API:

- Is the owning domain clear?
- Is the contract necessary?
- Are types and names unambiguous?
- Are errors documented?
- Are units and assumptions explicit?
- Are dependencies acceptable?
- Are internal details hidden?
- Are tests available?
- Are compatibility implications understood?

## 11. Acceptance criteria

A package API is acceptable when consumers can use its supported
entry points without relying on private implementation details,
and its behavior is documented and verifiable.
---

## Public API traceability clarification

**Review marker:** ODPA-REVIEW-CORRECTIONS-20261201
**Status:** Draft clarification — Not Approved

Every supported public API must have traceable evidence
across the following elements:

1. Public contract definition.
2. Source entrypoint.
3. Package export declaration, where applicable.
4. Runtime artifact.
5. Type declaration artifact, where applicable.
6. API documentation.
7. Contract tests.
8. Verification evidence.

A public API must not be considered verified solely
because its source file exists or its package builds.

For every supported public entrypoint, reviewers must
be able to identify the intended consumer-facing contract
and the corresponding verification evidence.

Private implementation modules must not be exposed
through undocumented wildcard exports or accidental
subpath imports.

Changes to an exported contract must be reviewed for
consumer compatibility and documented migration impact.

---

## Review clarification — public API traceability

**Review marker:** ODPA-PHASE-2-1-CORRECTIONS
**Status:** Draft clarification — Not Approved

Every supported public API must be traceable across its contract and
implementation artifacts.

Where applicable, the API record must identify:

1. The owning package and domain.
2. The API contract and intended consumer.
3. The source entrypoint and exported symbol.
4. The package manifest export declaration.
5. The built runtime entrypoint or artifact.
6. The corresponding type declaration.
7. Relevant usage and contract documentation.
8. Contract tests and compatibility tests.
9. Verification commands, results, and evidence revision.

A symbol's presence in source code does not establish that it is part of
the supported public API.

A manifest export declaration does not, by itself, prove that the
referenced runtime artifact and type declaration exist or are correct.

An API must not be represented as verified unless the applicable
contract, export, runtime, type, documentation, and test evidence has
been inspected. Inapplicable evidence must be explicitly identified as
not applicable, with a reason.
