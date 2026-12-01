import type {
  SolarAuditLoad,
} from "../../../../domain/load.js";

import {
  expectEnum,
  expectFiniteNumber,
  expectOptionalFiniteNumber,
  expectOptionalString,
  expectRecord,
  expectString,
  type ValidationContext,
} from "./validation-guards.js";

const LOAD_CATEGORIES = [
  "LIGHTING",
  "HVAC",
  "MOTOR",
  "PUMP",
  "APPLIANCE",
  "OFFICE",
  "IT",
  "INDUSTRIAL",
  "OTHER",
] as const;

const LOAD_PHASES = [
  "SINGLE_PHASE",
  "THREE_PHASE",
] as const;

export function parseLoad(
  value: unknown,
  context: ValidationContext,
): SolarAuditLoad {
  const record = expectRecord(value, context);

  expectString(record.id, context, "$.id");
  expectString(record.projectId, context, "$.projectId");
  expectString(record.name, context, "$.name");

  expectEnum(
    record.category,
    LOAD_CATEGORIES,
    context,
    "$.category",
  );

  expectFiniteNumber(record.quantity, context, "$.quantity");
  expectFiniteNumber(record.ratedPowerW, context, "$.ratedPowerW");
  expectFiniteNumber(record.powerFactor, context, "$.powerFactor");

  expectOptionalFiniteNumber(
    record.efficiency,
    context,
    "$.efficiency",
  );

  expectFiniteNumber(
    record.operatingHoursPerDay,
    context,
    "$.operatingHoursPerDay",
  );

  expectFiniteNumber(
    record.operatingDaysPerMonth,
    context,
    "$.operatingDaysPerMonth",
  );

  expectOptionalFiniteNumber(
    record.demandFactor,
    context,
    "$.demandFactor",
  );

  expectEnum(
    record.phase,
    LOAD_PHASES,
    context,
    "$.phase",
  );

  expectOptionalString(
    record.description,
    context,
    "$.description",
  );

  return record as unknown as SolarAuditLoad;
}
