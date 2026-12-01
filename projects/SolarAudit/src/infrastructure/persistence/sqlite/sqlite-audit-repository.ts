import type {
  SolarAudit,
} from "../../../domain/audit.js";

import type {
  AuditRepository,
} from "../../../persistence/index.js";

import type {
  SqliteDatabase,
} from "./database/sqlite-database.js";

import {
  parseAudit,
  parseJsonPayload,
} from "./validation/index.js";

import {
  fail,
} from "./validation/validation-guards.js";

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
      SELECT id, project_id, payload
      FROM solar_audit_audits
      WHERE id = ?
    `).get(auditId) as
      | { id: string; project_id: string; payload: string }
      | undefined;

    if (!row) {
      return undefined;
    }

    const context = {
      entity: "audit" as const,
      rowId: row.id,
    };

    const audit = parseAudit(
      parseJsonPayload(row.payload, context),
      context,
    );

    if (audit.id !== row.id) {
      fail(context, "$.id", "Does not match the database id column.");
    }

    if (audit.projectId !== row.project_id) {
      fail(
        context,
        "$.projectId",
        "Does not match the database project_id column.",
      );
    }

    return audit;
  }

  async save(
    audit: SolarAudit,
  ): Promise<SolarAudit> {
    return this.create(audit);
  }
}
