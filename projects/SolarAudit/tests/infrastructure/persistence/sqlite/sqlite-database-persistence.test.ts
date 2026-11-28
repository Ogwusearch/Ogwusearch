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

describe("SQLite file persistence", () => {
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
