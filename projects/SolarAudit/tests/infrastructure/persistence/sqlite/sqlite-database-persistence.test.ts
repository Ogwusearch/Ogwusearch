import Database from "better-sqlite3";

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

import {
  mkdtempSync,
  rmSync,
} from "node:fs";

import {
  tmpdir,
} from "node:os";

import {
  join,
} from "node:path";

import {
  SqliteDatabase,
  SqliteProjectRepository,
} from "../../../../src/infrastructure/index.js";

import {
  SQLITE_SCHEMA,
} from "../../../../src/infrastructure/persistence/sqlite/database/schema.js";

describe("SQLite file persistence", () => {
  it("migrates a fresh database to schema version 1", () => {
    database = new SqliteDatabase();

    expect(
      database.connection.pragma("user_version", { simple: true }),
    ).toBe(1);

    const tables = database.connection.prepare(`
      SELECT name
      FROM sqlite_master
      WHERE type = 'table'
        AND name LIKE 'solar_audit_%'
      ORDER BY name
    `).all() as { name: string }[];

    expect(tables.map((table) => table.name)).toEqual([
      "solar_audit_audits",
      "solar_audit_loads",
      "solar_audit_projects",
      "solar_audit_results",
    ]);
  });

  it("adopts an existing unversioned database without losing records", async () => {
    const filename = join(directory, "legacy-solar-audit.sqlite");
    const legacyDatabase = new Database(filename);

    const project = {
      id: "legacy-project-001",
      name: "Legacy Solar Project",
      description: "Created before schema migrations",
      createdAt: "2026-10-01T10:00:00.000Z",
      updatedAt: "2026-10-01T10:00:00.000Z",
    };

    legacyDatabase.exec(SQLITE_SCHEMA);

    legacyDatabase.prepare(`
      INSERT INTO solar_audit_projects (id, payload)
      VALUES (?, ?)
    `).run(project.id, JSON.stringify(project));

    expect(
      legacyDatabase.pragma("user_version", { simple: true }),
    ).toBe(0);

    legacyDatabase.close();

    database = new SqliteDatabase(filename);

    expect(
      database.connection.pragma("user_version", { simple: true }),
    ).toBe(1);

    const repository = new SqliteProjectRepository(database);

    await expect(
      repository.findById(project.id),
    ).resolves.toEqual(project);
  });


  it("rolls back a failed migration without advancing the schema version", () => {
    const filename = join(directory, "failed-migration.sqlite");
    const legacyDatabase = new Database(filename);

    // This deliberately incomplete legacy table causes migration v1
    // to fail when it attempts to create the project_id index.
    legacyDatabase.exec(`
      CREATE TABLE solar_audit_audits (
        id TEXT PRIMARY KEY NOT NULL,
        payload TEXT NOT NULL
      );
    `);

    legacyDatabase.close();

    expect(
      () => new SqliteDatabase(filename),
    ).toThrow();

    const verificationDatabase = new Database(filename);

    expect(
      verificationDatabase.pragma("user_version", { simple: true }),
    ).toBe(0);

    const projectsTable = verificationDatabase.prepare(`
      SELECT name
      FROM sqlite_master
      WHERE type = 'table'
        AND name = 'solar_audit_projects'
    `).get();

    expect(projectsTable).toBeUndefined();

    // The pre-existing incompatible table remains untouched.
    const auditsColumns = verificationDatabase.prepare(
      "PRAGMA table_info(solar_audit_audits)",
    ).all() as { name: string }[];

    expect(auditsColumns.map((column) => column.name)).toEqual([
      "id",
      "payload",
    ]);

    verificationDatabase.close();
  });

  it("rejects a database with a newer unsupported schema version", () => {
    const filename = join(directory, "newer-schema.sqlite");
    const newerDatabase = new Database(filename);

    newerDatabase.pragma("user_version = 999");
    newerDatabase.close();

    expect(
      () => new SqliteDatabase(filename),
    ).toThrow(/newer than the supported version/);

    const verificationDatabase = new Database(filename);

    expect(
      verificationDatabase.pragma("user_version", { simple: true }),
    ).toBe(999);

    verificationDatabase.close();
  });


  let directory: string;
  let database: SqliteDatabase | undefined;

  beforeEach(() => {
    directory = mkdtempSync(
      join(tmpdir(), "solar-audit-sqlite-"),
    );
  });

  afterEach(() => {
    database?.close();
    database = undefined;

    rmSync(directory, {
      recursive: true,
      force: true,
    });
  });

  it("preserves project data after closing and reopening the database", async () => {
    const filename = join(directory, "solar-audit.sqlite");

    database = new SqliteDatabase(filename);

    const firstRepository =
      new SqliteProjectRepository(database);

    const project = {
      id: "persistent-project-001",
      name: "Persistent Solar Project",
      description: "File-backed persistence test",
      createdAt: "2026-10-01T10:00:00.000Z",
      updatedAt: "2026-10-01T10:00:00.000Z",
    };

    await firstRepository.create(project);

    database.close();
    database = undefined;

    database = new SqliteDatabase(filename);

    const reopenedRepository =
      new SqliteProjectRepository(database);

    await expect(
      reopenedRepository.findById(project.id),
    ).resolves.toEqual(project);
  });
});
