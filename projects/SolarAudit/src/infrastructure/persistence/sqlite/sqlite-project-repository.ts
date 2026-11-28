import type {
  SolarAuditProject,
} from "../../../domain/project.js";

import type {
  ProjectRepository,
} from "../../../persistence/index.js";

import type {
  SqliteDatabase,
} from "./database/sqlite-database.js";

export class SqliteProjectRepository implements ProjectRepository {
  constructor(
    private readonly database: SqliteDatabase,
  ) {}

  async create(
    project: SolarAuditProject,
  ): Promise<SolarAuditProject> {
    this.database.connection.prepare(`
      INSERT INTO solar_audit_projects (id, payload)
      VALUES (?, ?)
      ON CONFLICT(id) DO UPDATE SET payload = excluded.payload
    `).run(project.id, JSON.stringify(project));

    return project;
  }

  async findById(
    projectId: string,
  ): Promise<SolarAuditProject | undefined> {
    const row = this.database.connection.prepare(`
      SELECT payload
      FROM solar_audit_projects
      WHERE id = ?
    `).get(projectId) as { payload: string } | undefined;

    return row
      ? JSON.parse(row.payload) as SolarAuditProject
      : undefined;
  }

  async save(
    project: SolarAuditProject,
  ): Promise<SolarAuditProject> {
    return this.create(project);
  }
}
