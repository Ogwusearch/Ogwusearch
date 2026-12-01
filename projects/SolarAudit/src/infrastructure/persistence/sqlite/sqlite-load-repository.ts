import type {
  SolarAuditLoad,
} from "../../../domain/load.js";

import type {
  LoadRepository,
} from "../../../persistence/index.js";

import type {
  SqliteDatabase,
} from "./database/sqlite-database.js";

import {
  parseJsonPayload,
  parseLoad,
} from "./validation/index.js";

import {
  fail,
} from "./validation/validation-guards.js";

export class SqliteLoadRepository implements LoadRepository {
  constructor(
    private readonly database: SqliteDatabase,
  ) {}

  async create(
    load: SolarAuditLoad,
  ): Promise<SolarAuditLoad> {
    this.database.connection.prepare(`
      INSERT INTO solar_audit_loads (id, project_id, payload)
      VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        project_id = excluded.project_id,
        payload = excluded.payload
    `).run(
      load.id,
      load.projectId,
      JSON.stringify(load),
    );

    return load;
  }

  private parseRow(row: {
    id: string;
    project_id: string;
    payload: string;
  }): SolarAuditLoad {
    const context = {
      entity: "load" as const,
      rowId: row.id,
    };

    const load = parseLoad(
      parseJsonPayload(row.payload, context),
      context,
    );

    if (load.id !== row.id) {
      fail(context, "$.id", "Does not match the database id column.");
    }

    if (load.projectId !== row.project_id) {
      fail(
        context,
        "$.projectId",
        "Does not match the database project_id column.",
      );
    }

    return load;
  }

  async findById(
    loadId: string,
  ): Promise<SolarAuditLoad | undefined> {
    const row = this.database.connection.prepare(`
      SELECT id, project_id, payload
      FROM solar_audit_loads
      WHERE id = ?
    `).get(loadId) as
      | { id: string; project_id: string; payload: string }
      | undefined;

    return row ? this.parseRow(row) : undefined;
  }

  async findByProjectId(
    projectId: string,
  ): Promise<readonly SolarAuditLoad[]> {
    const rows = this.database.connection.prepare(`
      SELECT id, project_id, payload
      FROM solar_audit_loads
      WHERE project_id = ?
      ORDER BY rowid
    `).all(projectId) as {
      id: string;
      project_id: string;
      payload: string;
    }[];

    return rows.map((row) => this.parseRow(row));
  }

  async save(
    load: SolarAuditLoad,
  ): Promise<SolarAuditLoad> {
    return this.create(load);
  }
}
