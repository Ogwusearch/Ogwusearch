import type {
  SolarAuditProject,
} from "../../../../domain/project.js";

import {
  expectOptionalString,
  expectRecord,
  expectString,
  type ValidationContext,
} from "./validation-guards.js";

export function parseProject(
  value: unknown,
  context: ValidationContext,
): SolarAuditProject {
  const record = expectRecord(value, context);

  expectString(record.id, context, "$.id");
  expectString(record.name, context, "$.name");
  expectOptionalString(record.description, context, "$.description");
  expectString(record.createdAt, context, "$.createdAt");
  expectString(record.updatedAt, context, "$.updatedAt");

  return record as unknown as SolarAuditProject;
}
