import {
  describe,
  expect,
  it,
} from "vitest";

import {
  parseProject,
  parseAudit,
  parseLoad,
  SqlitePersistenceError,
} from "../../../../src/infrastructure/persistence/sqlite/validation/index.js";

const context = {
  entity: "project" as const,
  rowId: "row-001",
};

describe("SQLite entity parsers", () => {
  it("parses a project and preserves additional properties", () => {
    const project = {
      id: "project-001",
      name: "Solar Project",
      description: "Test project",
      createdAt: "2026-10-01T10:00:00.000Z",
      updatedAt: "2026-10-01T10:00:00.000Z",
      futureProperty: {
        preserved: true,
      },
    };

    expect(parseProject(project, context)).toEqual(project);
  });

  it("rejects a project with a missing required field", () => {
    expect(() => parseProject(
      {
        id: "project-001",
        createdAt: "2026-10-01T10:00:00.000Z",
        updatedAt: "2026-10-01T10:00:00.000Z",
      },
      context,
    )).toThrowError(
      'Invalid persisted project "row-001" at $.name: Expected a non-empty string.',
    );
  });

  it("parses an audit with a valid status", () => {
    const audit = {
      id: "audit-001",
      projectId: "project-001",
      name: "Load Audit",
      status: "RUNNING",
      createdAt: "2026-10-01T10:00:00.000Z",
      updatedAt: "2026-10-01T10:00:00.000Z",
    };

    expect(parseAudit(
      audit,
      { entity: "audit", rowId: "audit-001" },
    )).toEqual(audit);
  });

  it("rejects an unknown audit status", () => {
    expect(() => parseAudit(
      {
        id: "audit-001",
        projectId: "project-001",
        name: "Load Audit",
        status: "PAUSED",
        createdAt: "2026-10-01T10:00:00.000Z",
        updatedAt: "2026-10-01T10:00:00.000Z",
      },
      { entity: "audit", rowId: "audit-001" },
    )).toThrowError(
      /at \$\.status: Expected one of:/,
    );
  });

  it("parses a complete load", () => {
    const load = {
      id: "load-001",
      projectId: "project-001",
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

    expect(parseLoad(
      load,
      { entity: "load", rowId: "load-001" },
    )).toEqual(load);
  });

  it("rejects non-finite load values", () => {
    expect(() => parseLoad(
      {
        id: "load-001",
        projectId: "project-001",
        name: "Refrigerator",
        category: "APPLIANCE",
        quantity: 1,
        ratedPowerW: Number.NaN,
        powerFactor: 0.9,
        operatingHoursPerDay: 8,
        operatingDaysPerMonth: 30,
        phase: "SINGLE_PHASE",
      },
      { entity: "load", rowId: "load-001" },
    )).toThrowError(
      /at \$\.ratedPowerW: Expected a finite number/,
    );
  });

  it("rejects arrays instead of entity objects", () => {
    expect(() => parseProject(
      [],
      context,
    )).toThrow(SqlitePersistenceError);
  });
});
