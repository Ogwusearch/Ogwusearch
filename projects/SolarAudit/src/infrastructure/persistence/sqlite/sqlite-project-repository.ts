import type {
  SolarAuditProject,
} from "../../../domain/project.js";

import type {
  ProjectRepository,
} from "../../../persistence/index.js";

import type {
  SqliteDatabase,
} from "./database/sqlite-database.js";

import {
  parseJsonPayload,
  parseProject,
} from "./validation/index.js";

import {
  fail,
} from "./validation/validation-guards.js";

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
      SELECT id, payload
      FROM solar_audit_projects
      WHERE id = ?
    `).get(projectId) as
      | { id: string; payload: string }
      | undefined;

    if (!row) {
      return undefined;
    }

    const context = {
      entity: "project" as const,
      rowId: row.id,
    };

    const project = parseProject(
      parseJsonPayload(row.payload, context),
      context,
    );

    if (project.id !== row.id) {
      fail(context, "$.id", "Does not match the database id column.");
    }

    return project;
  }

  async save(
    project: SolarAuditProject,
  ): Promise<SolarAuditProject> {
    return this.create(project);
  }
}
