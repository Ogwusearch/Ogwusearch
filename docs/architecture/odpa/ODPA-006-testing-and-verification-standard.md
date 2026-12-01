# ODPA-006 — Testing and Verification Standard

**Status:** Draft — Not Approved
**Version:** 0.1.0
**Document ID:** ODPA-006

## 1. Purpose

This standard defines the minimum verification expectations for
reusable packages and their changes.

Verification must establish that implemented behavior satisfies
documented contracts and does not introduce unacceptable regressions.

## 2. Verification principles

- Tests must verify observable behavior.
- Critical domain rules require explicit tests.
- Failure cases must be tested.
- Integration boundaries must be verified.
- Numerical calculations require appropriate numerical checks.
- Verification claims must be supported by recorded evidence.
- A test not executed must not be reported as passing.

## 3. Test categories

| Category | Purpose |
|---|---|
| Unit | Verify isolated functions and behavior |
| Contract | Verify public API expectations |
| Validation | Verify accepted and rejected inputs |
| Integration | Verify interactions between packages or adapters |
| Regression | Protect previously verified behavior |
| Security | Verify relevant trust and access boundaries |
| Numerical | Verify calculation correctness and numerical properties |
| Build | Verify compilation and package build outputs |
| Type checking | Verify static type contracts |

Not every package requires every category. Applicable categories
must be identified and justified.

## 4. Engineering and numerical packages

Engineering packages should test, where applicable:

- Nominal operating cases.
- Boundary conditions.
- Invalid and non-finite values.
- Unsupported configurations.
- Units and dimensional consistency.
- Sign conventions.
- Conservation or invariant properties.
- Numerical stability.
- Singular or ill-conditioned systems.
- Error and warning reporting.
- Reproducibility.

Reference values and tolerances must have a documented basis.

Tests must not use arbitrary tolerances that conceal incorrect results.

## 5. Public API verification

Tests should verify that supported exports:

- Exist.
- Have the expected types.
- Preserve documented behavior.
- Handle invalid input predictably.
- Do not expose unintended internal contracts.

## 6. Dependency verification

Meaningful dependency changes should include checks for:

- Dependency declaration accuracy.
- Circular dependencies.
- Unsupported internal imports.
- Type compatibility.
- Integration regressions.

## 7. Required evidence

A verification record should include:

- Package name and version.
- Source revision or commit.
- Date of verification.
- Environment and relevant tool versions.
- Exact command executed.
- Result and exit status.
- Relevant test output.
- Known limitations or skipped checks.

## 8. Verification result states

| State | Meaning |
|---|---|
| PASS | Required checks completed successfully |
| PASS_WITH_WARNINGS | Required checks passed with documented warnings |
| FAIL | One or more required checks failed |
| BLOCKED | Verification could not proceed |
| NOT_VERIFIED | No sufficient verification evidence exists |

A successful build alone does not establish complete package correctness.

## 9. Change verification

Before accepting a meaningful package change, run applicable:

1. Formatting and static checks.
2. Type checking.
3. Unit and validation tests.
4. Contract tests.
5. Integration and regression tests.
6. Build verification.
7. Diff and repository-state review.

The exact commands depend on the package and repository configuration.

## 10. Acceptance criteria

A package change is verified only when applicable checks have been
executed, results recorded, failures addressed or accepted through
documented review, and remaining limitations disclosed.
---

## Public contract verification traceability

**Review marker:** ODPA-REVIEW-CORRECTIONS-20261201
**Status:** Draft clarification — Not Approved

Verification evidence for a reusable package must identify
which supported public contracts were tested.

Where applicable, evidence must connect:

- Public API or contract identifier.
- Exported package entrypoint.
- Contract or integration test.
- Exact verification command.
- Source revision.
- Verification result.
- Known limitations or skipped checks.

A passing unit test does not by itself prove that a public
package entrypoint is correctly exported or consumable.

A successful build does not establish API compatibility.

A package with unverified public entrypoints must not
be reported as fully verified.

Verification status must remain NOT_VERIFIED when
required evidence has not been produced.

---

## Review clarification — verification evidence and API traceability

**Review marker:** ODPA-PHASE-2-1-CORRECTIONS
**Status:** Draft clarification — Not Approved

Verification evidence must be traceable to the package and contract
being verified.

A verification record should identify:

- Package name and inspected revision.
- Public contract or behavior under verification.
- Relevant source entrypoint and manifest export.
- Runtime artifact and type declaration, where applicable.
- Tests executed and their scope.
- Exact verification command or reproducible procedure.
- Result, including failures and skipped checks.
- Known limitations, exclusions, and unresolved findings.

A successful build does not independently prove API compatibility.
Passing unit tests do not independently prove that the published export
map, runtime artifacts, and type declarations are correct.

Verification claims must be limited to the evidence actually collected.
A check that was not run must not be reported as passed.
