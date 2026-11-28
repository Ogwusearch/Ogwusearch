import type {
  AuditCalculationResult,
} from "../../../domain/result.js";

import type {
  ResultRepository,
} from "../../../persistence/index.js";

import type {
  SqliteDatabase,
} from "./database/sqlite-database.js";

export class SqliteResultRepository implements ResultRepository {
  constructor(
    private readonly database: SqliteDatabase,
  ) {}

  async save(
    result: AuditCalculationResult,
  ): Promise<AuditCalculationResult> {
    this.database.connection.prepare(`
      INSERT INTO solar_audit_results (
        audit_id,
        calculation_name,
        saved_at,
        payload
      )
      VALUES (?, ?, ?, ?)
      ON CONFLICT(audit_id, calculation_name) DO UPDATE SET
        saved_at = excluded.saved_at,
        payload = excluded.payload
    `).run(
      result.auditId,
      result.calculationName,
      result.savedAt,
      JSON.stringify(result),
    );

    return result;
  }

  async findByAuditId(
    auditId: string,
  ): Promise<readonly AuditCalculationResult[]> {
    const rows = this.database.connection.prepare(`
      SELECT payload
      FROM solar_audit_results
      WHERE audit_id = ?
      ORDER BY rowid
    `).all(auditId) as { payload: string }[];

    return rows.map(
      (row) => JSON.parse(row.payload) as AuditCalculationResult,
    );
  }
}
