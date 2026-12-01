import type {
  ProjectRepository,
  AuditRepository,
  LoadRepository,
  ResultRepository,
} from "../../../persistence/index.js";

import { SqliteDatabase } from "./database/sqlite-database.js";

import { SqliteProjectRepository } from "./sqlite-project-repository.js";
import { SqliteAuditRepository } from "./sqlite-audit-repository.js";
import { SqliteLoadRepository } from "./sqlite-load-repository.js";
import { SqliteResultRepository } from "./sqlite-result-repository.js";

export interface SqlitePersistence {
  readonly projects: ProjectRepository;
  readonly audits: AuditRepository;
  readonly loads: LoadRepository;
  readonly results: ResultRepository;
  close(): void;
}

/**
 * Creates all SolarAudit SQLite repositories using one shared connection.
 *
 * The caller owns the returned persistence lifecycle and must call close()
 * when the application is shutting down.
 */
export function createSqlitePersistence(
  filename: string,
): SqlitePersistence {
  if (!filename.trim()) {
    throw new Error(
      "A non-empty SQLite database filename is required.",
    );
  }

  const database = new SqliteDatabase(filename);

  try {
    return {
      projects: new SqliteProjectRepository(database),
      audits: new SqliteAuditRepository(database),
      loads: new SqliteLoadRepository(database),
      results: new SqliteResultRepository(database),
      close: () => database.close(),
    };
  } catch (error) {
    database.close();
    throw error;
  }
}
