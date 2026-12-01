export type SqlitePersistenceEntity =
  | "project"
  | "audit"
  | "load"
  | "result";

export interface SqlitePersistenceErrorDetails {
  readonly entity: SqlitePersistenceEntity;
  readonly rowId: string;
  readonly path: string;
  readonly message: string;
}

export class SqlitePersistenceError extends Error {
  readonly entity: SqlitePersistenceEntity;
  readonly rowId: string;
  readonly path: string;

  constructor(details: SqlitePersistenceErrorDetails) {
    super(
      `Invalid persisted ${details.entity} "${details.rowId}" ` +
      `at ${details.path}: ${details.message}`,
    );

    this.name = "SqlitePersistenceError";
    this.entity = details.entity;
    this.rowId = details.rowId;
    this.path = details.path;
  }
}
