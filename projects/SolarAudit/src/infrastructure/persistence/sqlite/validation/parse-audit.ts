import type {
  SolarAudit,
} from "../../../../domain/audit.js";

import {
  expectEnum,
  expectRecord,
  expectString,
  type ValidationContext,
} from "./validation-guards.js";

const AUDIT_STATUSES = [
  "DRAFT",
  "RUNNING",
  "COMPLETED",
  "FAILED",
] as const;

export function parseAudit(
  value: unknown,
  context: ValidationContext,
): SolarAudit {
  const record = expectRecord(value, context);

  expectString(record.id, context, "$.id");
  expectString(record.projectId, context, "$.projectId");
  expectString(record.name, context, "$.name");
  expectEnum(record.status, AUDIT_STATUSES, context, "$.status");
  expectString(record.createdAt, context, "$.createdAt");
  expectString(record.updatedAt, context, "$.updatedAt");

  return record as unknown as SolarAudit;
}
