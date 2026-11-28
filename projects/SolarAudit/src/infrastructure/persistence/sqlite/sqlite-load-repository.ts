import type {
  SolarAuditLoad,
} from "../../../domain/load.js";

import type {
  LoadRepository,
} from "../../../persistence/index.js";

import type {
  SqliteDatabase,
} from "./database/sqlite-database.js";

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

  async findById(
    loadId: string,
  ): Promise<SolarAuditLoad | undefined> {
    const row = this.database.connection.prepare(`
      SELECT payload
      FROM solar_audit_loads
      WHERE id = ?
    `).get(loadId) as { payload: string } | undefined;

    return row
      ? JSON.parse(row.payload) as SolarAuditLoad
      : undefined;
  }

  async findByProjectId(
    projectId: string,
  ): Promise<readonly SolarAuditLoad[]> {
    const rows = this.database.connection.prepare(`
      SELECT payload
      FROM solar_audit_loads
      WHERE project_id = ?
      ORDER BY rowid
    `).all(projectId) as { payload: string }[];

    return rows.map(
      (row) => JSON.parse(row.payload) as SolarAuditLoad,
    );
  }

  async save(
    load: SolarAuditLoad,
  ): Promise<SolarAuditLoad> {
    return this.create(load);
  }
}
