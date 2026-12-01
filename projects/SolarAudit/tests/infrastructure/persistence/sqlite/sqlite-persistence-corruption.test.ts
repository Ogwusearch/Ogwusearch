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

import {
  SqlitePersistenceError,
} from "../../../../src/infrastructure/persistence/sqlite/validation/sqlite-persistence-error.js";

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


  function createResult(
    auditId: string,
  ): AuditCalculationResult {
    return {
      auditId,
      calculationName: "load-audit",
      savedAt: "2026-10-01T12:00:00.000Z",
      result: {
        status: "SUCCESS",
        valid: true,
        value: {
          loads: [],
          totalConnectedLoadW: 500,
          totalRunningLoadW: 500,
          normalCoincidentDemandW: 500,
          totalApparentPowerVA: 500,
          dailyEnergyWh: 4000,
          monthlyEnergyWh: 120000,
          peakDemandW: 500,
          designMargin: 0.2,
          designPeakDemandW: 600,
        },
        errors: [],
        warnings: [],
        assumptions: [],
        trace: {
          steps: [],
        },
        metadata: {},
      },
    };
  }

describe("SQLite persistence corruption detection", () => {
  let database: SqliteDatabase;

  beforeEach(() => {
    database = new SqliteDatabase();
  });

  afterEach(() => {
    database.close();
  });

  function createProject(id: string): SolarAuditProject {
    return {
      id,
      name: "Solar Project",
      description: "Corruption test project",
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
    };
  }

  it("rejects malformed project JSON", async () => {
    const repository = new SqliteProjectRepository(database);
    const project = createProject("project-corrupt-json");

    await repository.create(project);

    database.connection.prepare(`
      UPDATE solar_audit_projects
      SET payload = ?
      WHERE id = ?
    `).run("{invalid-json", project.id);

    await expect(
      repository.findById(project.id),
    ).rejects.toMatchObject({
      name: "SqlitePersistenceError",
      entity: "project",
      rowId: project.id,
      path: "$",
    });
  });

  it("rejects a project whose JSON id disagrees with its SQL id", async () => {
    const repository = new SqliteProjectRepository(database);
    const project = createProject("project-id-mismatch");

    await repository.create(project);

    database.connection.prepare(`
      UPDATE solar_audit_projects
      SET payload = ?
      WHERE id = ?
    `).run(
      JSON.stringify({
        ...project,
        id: "different-project-id",
      }),
      project.id,
    );

    await expect(
      repository.findById(project.id),
    ).rejects.toMatchObject({
      name: "SqlitePersistenceError",
      entity: "project",
      rowId: project.id,
      path: "$.id",
    });
  });

  it("rejects an audit with an invalid persisted status", async () => {
    const repository = new SqliteAuditRepository(database);
    const audit = createAudit(
      "audit-invalid-status",
      "project-001",
    );

    await repository.create(audit);

    database.connection.prepare(`
      UPDATE solar_audit_audits
      SET payload = ?
      WHERE id = ?
    `).run(
      JSON.stringify({
        ...audit,
        status: "ARCHIVED",
      }),
      audit.id,
    );

    await expect(
      repository.findById(audit.id),
    ).rejects.toMatchObject({
      name: "SqlitePersistenceError",
      entity: "audit",
      rowId: audit.id,
      path: "$.status",
    });
  });

  it("rejects an audit whose projectId disagrees with its SQL column", async () => {
    const repository = new SqliteAuditRepository(database);
    const audit = createAudit(
      "audit-project-mismatch",
      "project-original",
    );

    await repository.create(audit);

    database.connection.prepare(`
      UPDATE solar_audit_audits
      SET project_id = ?
      WHERE id = ?
    `).run("project-different", audit.id);

    await expect(
      repository.findById(audit.id),
    ).rejects.toMatchObject({
      name: "SqlitePersistenceError",
      entity: "audit",
      rowId: audit.id,
      path: "$.projectId",
    });
  });

  it("rejects a load with an invalid persisted numeric field", async () => {
    const repository = new SqliteLoadRepository(database);
    const load = createLoad("load-invalid-number", "project-001");

    await repository.create(load);

    database.connection.prepare(`
      UPDATE solar_audit_loads
      SET payload = ?
      WHERE id = ?
    `).run(
      JSON.stringify({
        ...load,
        ratedPowerW: null,
      }),
      load.id,
    );

    await expect(
      repository.findById(load.id),
    ).rejects.toMatchObject({
      name: "SqlitePersistenceError",
      entity: "load",
      rowId: load.id,
      path: "$.ratedPowerW",
    });
  });

  it("rejects a load whose projectId disagrees with its SQL column", async () => {
    const repository = new SqliteLoadRepository(database);
    const load = createLoad(
      "load-project-mismatch",
      "project-original",
    );

    await repository.create(load);

    database.connection.prepare(`
      UPDATE solar_audit_loads
      SET project_id = ?
      WHERE id = ?
    `).run("project-different", load.id);

    await expect(
      repository.findById(load.id),
    ).rejects.toMatchObject({
      name: "SqlitePersistenceError",
      entity: "load",
      rowId: load.id,
      path: "$.projectId",
    });
  });

  it("validates every row returned by findByProjectId", async () => {
    const repository = new SqliteLoadRepository(database);

    const validLoad = createLoad(
      "load-valid",
      "project-collection",
    );

    const corruptLoad = createLoad(
      "load-corrupt",
      "project-collection",
    );

    await repository.create(validLoad);
    await repository.create(corruptLoad);

    database.connection.prepare(`
      UPDATE solar_audit_loads
      SET payload = ?
      WHERE id = ?
    `).run(
      JSON.stringify({
        ...corruptLoad,
        quantity: "two",
      }),
      corruptLoad.id,
    );

    await expect(
      repository.findByProjectId("project-collection"),
    ).rejects.toMatchObject({
      name: "SqlitePersistenceError",
      entity: "load",
      rowId: corruptLoad.id,
      path: "$.quantity",
    });
  });


  it("rejects malformed result JSON", async () => {
    const repository = new SqliteResultRepository(database);
    const result = createResult("audit-result-json");

    await repository.save(result);

    database.connection.prepare(`
      UPDATE solar_audit_results
      SET payload = ?
      WHERE audit_id = ?
    `).run("{invalid-json", result.auditId);

    await expect(
      repository.findByAuditId(result.auditId),
    ).rejects.toMatchObject({
      name: "SqlitePersistenceError",
      entity: "result",
      rowId: "audit-result-json:load-audit",
      path: "$",
    });
  });

  it("rejects a result with an invalid calculation status", async () => {
    const repository = new SqliteResultRepository(database);
    const result = createResult("audit-result-status");

    await repository.save(result);

    database.connection.prepare(`
      UPDATE solar_audit_results
      SET payload = ?
      WHERE audit_id = ?
    `).run(
      JSON.stringify({
        ...result,
        result: {
          ...result.result,
          status: "UNKNOWN",
        },
      }),
      result.auditId,
    );

    await expect(
      repository.findByAuditId(result.auditId),
    ).rejects.toMatchObject({
      name: "SqlitePersistenceError",
      entity: "result",
      rowId: "audit-result-status:load-audit",
      path: "$.result.status",
    });
  });

  it("rejects malformed load-audit output", async () => {
    const repository = new SqliteResultRepository(database);
    const result = createResult("audit-result-output");

    await repository.save(result);

    database.connection.prepare(`
      UPDATE solar_audit_results
      SET payload = ?
      WHERE audit_id = ?
    `).run(
      JSON.stringify({
        ...result,
        result: {
          ...result.result,
          value: {
            ...result.result.value,
            totalConnectedLoadW: null,
          },
        },
      }),
      result.auditId,
    );

    await expect(
      repository.findByAuditId(result.auditId),
    ).rejects.toMatchObject({
      name: "SqlitePersistenceError",
      entity: "result",
      rowId: "audit-result-output:load-audit",
      path: "$.result.value.totalConnectedLoadW",
    });
  });

  it("rejects a result whose auditId disagrees with its SQL column", async () => {
    const repository = new SqliteResultRepository(database);
    const result = createResult("audit-result-id");

    await repository.save(result);

    database.connection.prepare(`
      UPDATE solar_audit_results
      SET payload = ?
      WHERE audit_id = ?
    `).run(
      JSON.stringify({
        ...result,
        auditId: "different-audit-id",
      }),
      result.auditId,
    );

    await expect(
      repository.findByAuditId(result.auditId),
    ).rejects.toMatchObject({
      name: "SqlitePersistenceError",
      entity: "result",
      rowId: "audit-result-id:load-audit",
      path: "$.auditId",
    });
  });

  it("rejects a result whose calculationName disagrees with its SQL column", async () => {
    const repository = new SqliteResultRepository(database);
    const result = createResult("audit-result-calculation");

    await repository.save(result);

    database.connection.prepare(`
      UPDATE solar_audit_results
      SET calculation_name = ?
      WHERE audit_id = ?
    `).run("different-calculation", result.auditId);

    await expect(
      repository.findByAuditId(result.auditId),
    ).rejects.toMatchObject({
      name: "SqlitePersistenceError",
      entity: "result",
      rowId: "audit-result-calculation:different-calculation",
      path: "$.calculationName",
    });
  });

  it("rejects a result whose savedAt disagrees with its SQL column", async () => {
    const repository = new SqliteResultRepository(database);
    const result = createResult("audit-result-saved-at");

    await repository.save(result);

    database.connection.prepare(`
      UPDATE solar_audit_results
      SET saved_at = ?
      WHERE audit_id = ?
    `).run("2026-10-02T12:00:00.000Z", result.auditId);

    await expect(
      repository.findByAuditId(result.auditId),
    ).rejects.toMatchObject({
      name: "SqlitePersistenceError",
      entity: "result",
      rowId: "audit-result-saved-at:load-audit",
      path: "$.savedAt",
    });
  });

  it("throws the persistence-specific error class", async () => {
    const repository = new SqliteProjectRepository(database);
    const project = createProject("project-error-class");

    await repository.create(project);

    database.connection.prepare(`
      UPDATE solar_audit_projects
      SET payload = ?
      WHERE id = ?
    `).run("not-json", project.id);

    try {
      await repository.findById(project.id);
      throw new Error("Expected persisted data validation to fail.");
    } catch (error) {
      expect(error).toBeInstanceOf(SqlitePersistenceError);
    }
  });
});
