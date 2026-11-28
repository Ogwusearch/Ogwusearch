import type {
  SolarAudit,
} from "../../../domain/audit.js";

import type {
  AuditRepository,
} from "../../../persistence/index.js";

import type {
  SqliteDatabase,
} from "./database/sqlite-database.js";

export class SqliteAuditRepository implements AuditRepository {
  constructor(
    private readonly database: SqliteDatabase,
  ) {}

  async create(
    audit: SolarAudit,
  ): Promise<SolarAudit> {
    this.database.connection.prepare(`
      INSERT INTO solar_audit_audits (id, project_id, payload)
      VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        project_id = excluded.project_id,
        payload = excluded.payload
    `).run(
      audit.id,
      audit.projectId,
      JSON.stringify(audit),
    );

    return audit;
  }

  async findById(
    auditId: string,
  ): Promise<SolarAudit | undefined> {
    const row = this.database.connection.prepare(`
      SELECT payload
      FROM solar_audit_audits
      WHERE id = ?
    `).get(auditId) as { payload: string } | undefined;

    return row
      ? JSON.parse(row.payload) as SolarAudit
      : undefined;
  }

  async save(
    audit: SolarAudit,
  ): Promise<SolarAudit> {
    return this.create(audit);
  }
}
