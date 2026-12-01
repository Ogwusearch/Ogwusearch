import type {
  AuditCalculationResult,
} from "../../../../domain/result.js";

import {
  expectEnum,
  expectFiniteNumber,
  expectOptionalString,
  expectRecord,
  expectString,
  fail,
  type JsonRecord,
  type ValidationContext,
} from "./validation-guards.js";

const CALCULATION_STATUSES = [
  "SUCCESS",
  "WARNING",
  "ERROR",
] as const;

function expectBoolean(
  value: unknown,
  context: ValidationContext,
  path: string,
): void {
  if (typeof value !== "boolean") {
    fail(context, path, "Expected a boolean.");
  }
}

function expectArray(
  value: unknown,
  context: ValidationContext,
  path: string,
): unknown[] {
  if (!Array.isArray(value)) {
    fail(context, path, "Expected an array.");
  }

  return value;
}

function expectOptionalRecord(
  value: unknown,
  context: ValidationContext,
  path: string,
): void {
  if (value !== undefined) {
    expectRecordAt(value, context, path);
  }
}

function expectRecordAt(
  value: unknown,
  context: ValidationContext,
  path: string,
): JsonRecord {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    fail(context, path, "Expected an object.");
  }

  return value as JsonRecord;
}

function validateMetadata(
  value: unknown,
  context: ValidationContext,
  path: string,
): void {
  const metadata = expectRecordAt(value, context, path);

  for (const key of [
    "id",
    "module",
    "version",
    "projectId",
    "auditId",
    "name",
  ]) {
    expectOptionalString(
      metadata[key],
      context,
      `${path}.${key}`,
    );
  }

  if (metadata.tags !== undefined) {
    const tags = expectArray(
      metadata.tags,
      context,
      `${path}.tags`,
    );

    tags.forEach((tag, index) => {
      expectString(
        tag,
        context,
        `${path}.tags[${index}]`,
      );
    });
  }

  expectOptionalRecord(
    metadata.extras,
    context,
    `${path}.extras`,
  );
}

function validateIssue(
  value: unknown,
  expectedSeverity: "ERROR" | "WARNING",
  context: ValidationContext,
  path: string,
): void {
  const issue = expectRecordAt(value, context, path);

  expectString(issue.code, context, `${path}.code`);

  expectEnum(
    issue.severity,
    [expectedSeverity] as const,
    context,
    `${path}.severity`,
  );

  expectString(issue.message, context, `${path}.message`);
  expectOptionalString(issue.path, context, `${path}.path`);

  if (issue.metadata !== undefined) {
    validateMetadata(
      issue.metadata,
      context,
      `${path}.metadata`,
    );
  }
}

function validateIssues(
  value: unknown,
  severity: "ERROR" | "WARNING",
  context: ValidationContext,
  path: string,
): void {
  const issues = expectArray(value, context, path);

  issues.forEach((issue, index) => {
    validateIssue(
      issue,
      severity,
      context,
      `${path}[${index}]`,
    );
  });
}

function validateAssumptions(
  value: unknown,
  context: ValidationContext,
): void {
  const assumptions = expectArray(
    value,
    context,
    "$.result.assumptions",
  );

  assumptions.forEach((item, index) => {
    const path = `$.result.assumptions[${index}]`;
    const assumption = expectRecordAt(item, context, path);

    expectString(assumption.code, context, `${path}.code`);
    expectString(assumption.name, context, `${path}.name`);

    for (const key of [
      "unit",
      "description",
      "source",
      "reference",
    ]) {
      expectOptionalString(
        assumption[key],
        context,
        `${path}.${key}`,
      );
    }
  });
}

function validateTrace(
  value: unknown,
  context: ValidationContext,
): void {
  const trace = expectRecordAt(
    value,
    context,
    "$.result.trace",
  );

  const steps = expectArray(
    trace.steps,
    context,
    "$.result.trace.steps",
  );

  steps.forEach((item, index) => {
    const path = `$.result.trace.steps[${index}]`;
    const step = expectRecordAt(item, context, path);

    expectString(step.id, context, `${path}.id`);
    expectString(step.name, context, `${path}.name`);

    for (const key of [
      "description",
      "formula",
      "unit",
    ]) {
      expectOptionalString(
        step[key],
        context,
        `${path}.${key}`,
      );
    }

    if (step.sequence !== undefined) {
      expectFiniteNumber(
        step.sequence,
        context,
        `${path}.sequence`,
      );
    }

    for (const key of [
      "inputs",
      "outputs",
      "metadata",
    ]) {
      expectOptionalRecord(
        step[key],
        context,
        `${path}.${key}`,
      );
    }
  });
}

function validateLoadAuditOutput(
  value: unknown,
  context: ValidationContext,
): void {
  const output = expectRecordAt(
    value,
    context,
    "$.result.value",
  );

  const numericFields = [
    "totalConnectedLoadW",
    "totalRunningLoadW",
    "normalCoincidentDemandW",
    "totalApparentPowerVA",
    "dailyEnergyWh",
    "monthlyEnergyWh",
    "peakDemandW",
    "designMargin",
    "designPeakDemandW",
  ] as const;

  for (const field of numericFields) {
    expectFiniteNumber(
      output[field],
      context,
      `$.result.value.${field}`,
    );
  }

  const loads = expectArray(
    output.loads,
    context,
    "$.result.value.loads",
  );

  loads.forEach((item, index) => {
    const path = `$.result.value.loads[${index}]`;
    const load = expectRecordAt(item, context, path);

    expectString(load.loadId, context, `${path}.loadId`);

    for (const field of [
      "connectedLoadW",
      "runningLoadW",
      "apparentPowerVA",
    ] as const) {
      expectFiniteNumber(
        load[field],
        context,
        `${path}.${field}`,
      );
    }
  });
}

function validateCalculationResult(
  value: unknown,
  calculationName: string,
  context: ValidationContext,
): void {
  const result = expectRecordAt(
    value,
    context,
    "$.result",
  );

  expectEnum(
    result.status,
    CALCULATION_STATUSES,
    context,
    "$.result.status",
  );

  expectBoolean(
    result.valid,
    context,
    "$.result.valid",
  );

  validateIssues(
    result.errors,
    "ERROR",
    context,
    "$.result.errors",
  );

  validateIssues(
    result.warnings,
    "WARNING",
    context,
    "$.result.warnings",
  );

  validateAssumptions(result.assumptions, context);
  validateTrace(result.trace, context);
  validateMetadata(
    result.metadata,
    context,
    "$.result.metadata",
  );

  if (
    calculationName === "load-audit" &&
    result.value !== undefined
  ) {
    validateLoadAuditOutput(result.value, context);
  }
}

export function parseAuditCalculationResult(
  value: unknown,
  context: ValidationContext,
): AuditCalculationResult {
  const record = expectRecord(value, context);

  expectString(record.auditId, context, "$.auditId");
  expectString(
    record.calculationName,
    context,
    "$.calculationName",
  );
  expectString(record.savedAt, context, "$.savedAt");

  validateCalculationResult(
    record.result,
    record.calculationName as string,
    context,
  );

  return record as unknown as AuditCalculationResult;
}
