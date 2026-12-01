import {
  SqlitePersistenceError,
  type SqlitePersistenceEntity,
} from "./sqlite-persistence-error.js";

export interface SqlitePayloadContext {
  readonly entity: SqlitePersistenceEntity;
  readonly rowId: string;
}

export function parseJsonPayload(
  payload: unknown,
  context: SqlitePayloadContext,
): unknown {
  if (typeof payload !== "string") {
    throw new SqlitePersistenceError({
      ...context,
      path: "$",
      message: "Expected the database payload to be a string.",
    });
  }

  try {
    return JSON.parse(payload) as unknown;
  } catch {
    throw new SqlitePersistenceError({
      ...context,
      path: "$",
      message: "Stored payload is not valid JSON.",
    });
  }
}
