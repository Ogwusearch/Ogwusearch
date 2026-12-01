import type Database from "better-sqlite3";

import { SQLITE_SCHEMA } from "./schema.js";

interface SqliteMigration {
  readonly version: number;
  readonly up: (connection: Database.Database) => void;
}

const MIGRATIONS: readonly SqliteMigration[] = [
  {
    version: 1,
    up(connection) {
      connection.exec(SQLITE_SCHEMA);
    },
  },
];

export const CURRENT_SCHEMA_VERSION =
  MIGRATIONS[MIGRATIONS.length - 1]!.version;

export function migrateSqliteDatabase(
  connection: Database.Database,
): void {
  let currentVersion = connection.pragma(
    "user_version",
    { simple: true },
  ) as number;

  if (currentVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error(
      `SolarAudit database schema version ${currentVersion} ` +
      `is newer than the supported version ${CURRENT_SCHEMA_VERSION}. ` +
      "Upgrade the application before opening this database.",
    );
  }

  for (const migration of MIGRATIONS) {
    if (migration.version <= currentVersion) {
      continue;
    }

    if (migration.version !== currentVersion + 1) {
      throw new Error(
        `Missing SolarAudit database migration after version ${currentVersion}.`,
      );
    }

    const applyMigration = connection.transaction(() => {
      migration.up(connection);
      connection.pragma(`user_version = ${migration.version}`);
    });

    applyMigration();
    currentVersion = migration.version;
  }
}
