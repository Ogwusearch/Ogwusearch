export const SQLITE_SCHEMA = `
  CREATE TABLE IF NOT EXISTS solar_audit_projects (
    id TEXT PRIMARY KEY NOT NULL,
    payload TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS solar_audit_audits (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL,
    payload TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_solar_audit_audits_project_id
    ON solar_audit_audits(project_id);

  CREATE TABLE IF NOT EXISTS solar_audit_loads (
    id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL,
    payload TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_solar_audit_loads_project_id
    ON solar_audit_loads(project_id);

  CREATE TABLE IF NOT EXISTS solar_audit_results (
    audit_id TEXT NOT NULL,
    calculation_name TEXT NOT NULL,
    saved_at TEXT NOT NULL,
    payload TEXT NOT NULL,
    PRIMARY KEY (audit_id, calculation_name)
  );

  CREATE INDEX IF NOT EXISTS idx_solar_audit_results_audit_id
    ON solar_audit_results(audit_id);
`;
