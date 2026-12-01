import Database from "better-sqlite3";

import {
  migrateSqliteDatabase,
} from "./migrations.js";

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

    try {
      migrateSqliteDatabase(this.connection);
    } catch (error) {
      this.connection.close();
      throw error;
    }
  }

  close(): void {
    this.connection.close();
  }
}
