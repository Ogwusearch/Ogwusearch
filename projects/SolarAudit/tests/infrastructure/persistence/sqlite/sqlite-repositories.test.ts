import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";

import {
  SqliteDatabase,
  SqliteProjectRepository,
  SqliteAuditRepository,
  SqliteLoadRepository,
  SqliteResultRepository,
} from "../../../../src/infrastructure/index.js";

import type {
  SolarAuditProject,
} from "../../../../src/domain/project.js";

import type {
  SolarAudit,
} from "../../../../src/domain/audit.js";

import type {
  SolarAuditLoad,
} from "../../../../src/domain/load.js";

import type {
  AuditCalculationResult,
} from "../../../../src/domain/result.js";

function createAuditCalculationResult(
  auditId: string,
  totalConnectedLoadW: number,
  savedAt = "2026-10-01T12:00:00.000Z",
): AuditCalculationResult {
  return {
    auditId,
    calculationName: "load-audit",
    savedAt,
    result: {
      status: "SUCCESS",
      valid: true,
      value: {
        loads: [],
        totalConnectedLoadW,
        totalRunningLoadW: totalConnectedLoadW,
        normalCoincidentDemandW: totalConnectedLoadW,
        totalApparentPowerVA: totalConnectedLoadW,
        dailyEnergyWh: 0,
        monthlyEnergyWh: 0,
        peakDemandW: totalConnectedLoadW,
        designMargin: 0,
        designPeakDemandW: totalConnectedLoadW,
        nested: {
          preserved: true,
        },
      },
      errors: [],
      warnings: [
        {
          code: "REVIEW_LOAD_PROFILE",
          severity: "WARNING",
          message: "Review the assumed load profile.",
          path: "loads",
        },
      ],
      assumptions: [
        {
          code: "TEST_OPERATING_HOURS",
          name: "Operating hours",
          value: 8,
          unit: "h/day",
          source: "Repository test",
        },
      ],
      trace: {
        steps: [
          {
            id: "CONNECTED_LOAD",
            name: "Calculate connected load",
            outputs: {
              totalConnectedLoadW,
            },
            unit: "W",
            sequence: 1,
          },
        ],
      },
      metadata: {
        module: "@ogwusearch/solar-engine",
        version: "0.1.0",
        auditId,
        extras: {
          testFixture: true,
        },
      },
    },
  };
}

describe("SQLite repositories", () => {
  let database: SqliteDatabase;

  beforeEach(() => {
    database = new SqliteDatabase();
  });

  afterEach(() => {
    database.close();
  });

  function createProject(
    id: string,
  ): SolarAuditProject {
    return {
      id,
      name: "Solar Project",
      description: "Repository test project",
      createdAt: "2026-10-01T10:00:00.000Z",
      updatedAt: "2026-10-01T10:00:00.000Z",
    };
  }

  function createAudit(
    id: string,
    projectId: string,
  ): SolarAudit {
    return {
      id,
      projectId,
      name: "Load Audit",
      status: "DRAFT",
      createdAt: "2026-10-01T10:01:00.000Z",
      updatedAt: "2026-10-01T10:01:00.000Z",
    };
  }

  function createLoad(
    id: string,
    projectId: string,
  ): SolarAuditLoad {
    return {
      id,
      projectId,
      name: "Refrigerator",
      category: "APPLIANCE",
      quantity: 1,
      ratedPowerW: 500,
      powerFactor: 0.9,
      operatingHoursPerDay: 8,
      operatingDaysPerMonth: 30,
      phase: "SINGLE_PHASE",
      description: "Kitchen refrigerator",
    };
  }

  describe("SqliteProjectRepository", () => {
    it("creates and retrieves a project", async () => {
      const repository =
        new SqliteProjectRepository(database);

      const project = createProject("project-001");

      await repository.create(project);

      await expect(
        repository.findById(project.id),
      ).resolves.toEqual(project);
    });

    it("returns undefined for an unknown project", async () => {
      const repository =
        new SqliteProjectRepository(database);

      await expect(
        repository.findById("missing-project"),
      ).resolves.toBeUndefined();
    });

    it("updates an existing project through save", async () => {
      const repository =
        new SqliteProjectRepository(database);

      const project = createProject("project-001");

      await repository.create(project);

      const updated = {
        ...project,
        name: "Updated Solar Project",
      };

      await repository.save(updated);

      await expect(
        repository.findById(project.id),
      ).resolves.toEqual(updated);
    });
  });

  describe("SqliteAuditRepository", () => {
    it("creates and retrieves an audit", async () => {
      const repository =
        new SqliteAuditRepository(database);

      const audit = createAudit(
        "audit-001",
        "project-001",
      );

      await repository.create(audit);

      await expect(
        repository.findById(audit.id),
      ).resolves.toEqual(audit);
    });

    it("returns undefined for an unknown audit", async () => {
      const repository =
        new SqliteAuditRepository(database);

      await expect(
        repository.findById("missing-audit"),
      ).resolves.toBeUndefined();
    });

    it("updates an existing audit through save", async () => {
      const repository =
        new SqliteAuditRepository(database);

      const audit = createAudit(
        "audit-001",
        "project-001",
      );

      await repository.create(audit);

      const updated: SolarAudit = {
        ...audit,
        status: "COMPLETED",
        updatedAt: "2026-10-01T11:00:00.000Z",
      };

      await repository.save(updated);

      await expect(
        repository.findById(audit.id),
      ).resolves.toEqual(updated);
    });
  });

  describe("SqliteLoadRepository", () => {
    it("creates and retrieves a complete load", async () => {
      const repository =
        new SqliteLoadRepository(database);

      const load = createLoad(
        "load-001",
        "project-001",
      );

      await repository.create(load);

      await expect(
        repository.findById(load.id),
      ).resolves.toEqual(load);
    });

    it("returns undefined for an unknown load", async () => {
      const repository =
        new SqliteLoadRepository(database);

      await expect(
        repository.findById("missing-load"),
      ).resolves.toBeUndefined();
    });

    it("finds loads for a project in insertion order", async () => {
      const repository =
        new SqliteLoadRepository(database);

      const first = createLoad("load-001", "project-001");
      const second = createLoad("load-002", "project-001");
      const other = createLoad("load-003", "project-002");

      await repository.create(first);
      await repository.create(second);
      await repository.create(other);

      await expect(
        repository.findByProjectId("project-001"),
      ).resolves.toEqual([first, second]);
    });

    it("returns an empty array when a project has no loads", async () => {
      const repository =
        new SqliteLoadRepository(database);

      await expect(
        repository.findByProjectId("project-001"),
      ).resolves.toEqual([]);
    });

    it("updates an existing load through save", async () => {
      const repository =
        new SqliteLoadRepository(database);

      const load = createLoad("load-001", "project-001");

      await repository.create(load);

      const updated = {
        ...load,
        ratedPowerW: 750,
      };

      await repository.save(updated);

      await expect(
        repository.findById(load.id),
      ).resolves.toEqual(updated);
    });
  });

  describe("SqliteResultRepository", () => {
    it("saves and retrieves the complete calculation result", async () => {
      const repository =
        new SqliteResultRepository(database);

      const saved = createAuditCalculationResult(
        "audit-001",
        500,
      );

      await repository.save(saved);

      await expect(
        repository.findByAuditId("audit-001"),
      ).resolves.toEqual([saved]);
    });

    it("returns an empty array for an audit without results", async () => {
      const repository =
        new SqliteResultRepository(database);

      await expect(
        repository.findByAuditId("missing-audit"),
      ).resolves.toEqual([]);
    });

    it("replaces a result with the same audit and calculation name", async () => {
      const repository =
        new SqliteResultRepository(database);

      const original = createAuditCalculationResult(
        "audit-001",
        500,
      );

      const updated = createAuditCalculationResult(
        "audit-001",
        750,
        "2026-10-01T13:00:00.000Z",
      );

      await repository.save(original);
      await repository.save(updated);

      await expect(
        repository.findByAuditId("audit-001"),
      ).resolves.toEqual([updated]);
    });

    it("keeps results belonging to different audits separate", async () => {
      const repository =
        new SqliteResultRepository(database);

      const first = createAuditCalculationResult(
        "audit-001",
        500,
      );

      const second = createAuditCalculationResult(
        "audit-002",
        750,
      );

      await repository.save(first);
      await repository.save(second);

      await expect(
        repository.findByAuditId("audit-001"),
      ).resolves.toEqual([first]);

      await expect(
        repository.findByAuditId("audit-002"),
      ).resolves.toEqual([second]);
    });
  });
});
