import {
  SqlitePersistenceError,
  type SqlitePersistenceEntity,
} from "./sqlite-persistence-error.js";

export interface ValidationContext {
  readonly entity: SqlitePersistenceEntity;
  readonly rowId: string;
}

export type JsonRecord = Record<string, unknown>;

export function expectRecord(
  value: unknown,
  context: ValidationContext,
): JsonRecord {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    fail(context, "$", "Expected an object.");
  }

  return value as JsonRecord;
}

export function expectString(
  value: unknown,
  context: ValidationContext,
  path: string,
): string {
  if (typeof value !== "string" || value.length === 0) {
    fail(context, path, "Expected a non-empty string.");
  }

  return value;
}

export function expectOptionalString(
  value: unknown,
  context: ValidationContext,
  path: string,
): void {
  if (value !== undefined && typeof value !== "string") {
    fail(context, path, "Expected a string when provided.");
  }
}

export function expectFiniteNumber(
  value: unknown,
  context: ValidationContext,
  path: string,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    fail(context, path, "Expected a finite number.");
  }

  return value;
}

export function expectOptionalFiniteNumber(
  value: unknown,
  context: ValidationContext,
  path: string,
): void {
  if (
    value !== undefined &&
    (typeof value !== "number" || !Number.isFinite(value))
  ) {
    fail(context, path, "Expected a finite number when provided.");
  }
}

export function expectEnum<const T extends readonly string[]>(
  value: unknown,
  allowed: T,
  context: ValidationContext,
  path: string,
): T[number] {
  if (
    typeof value !== "string" ||
    !allowed.includes(value)
  ) {
    fail(
      context,
      path,
      `Expected one of: ${allowed.join(", ")}.`,
    );
  }

  return value as T[number];
}

export function fail(
  context: ValidationContext,
  path: string,
  message: string,
): never {
  throw new SqlitePersistenceError({
    ...context,
    path,
    message,
  });
}

export function expectMatchingString(
  value: unknown,
  expected: string,
  context: ValidationContext,
  path: string,
): void {
  const actual = expectString(value, context, path);

  if (actual !== expected) {
    fail(
      context,
      path,
      `Does not match the database column value "${expected}".`,
    );
  }
}
