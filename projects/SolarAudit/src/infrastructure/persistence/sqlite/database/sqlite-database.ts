import Database from "better-sqlite3";

import {
  SQLITE_SCHEMA,
} from "./schema.js";

/**
 * Shared SQLite connection for SolarAudit persistence adapters.
 *
 * The default database is in-memory. Supply a filename to
 * persist data between application restarts.
 */
export class SqliteDatabase {
  readonly connection: Database.Database;

  constructor(
    filename: string = ":memory:",
  ) {
    this.connection = new Database(filename);

    this.connection.exec(SQLITE_SCHEMA);
  }

  close(): void {
    this.connection.close();
  }
}
