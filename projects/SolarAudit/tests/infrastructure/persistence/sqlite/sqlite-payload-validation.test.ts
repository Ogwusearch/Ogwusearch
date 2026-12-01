import {
  describe,
  expect,
  it,
} from "vitest";

import {
  parseJsonPayload,
} from "../../../../src/infrastructure/persistence/sqlite/validation/parse-json-payload.js";

import {
  SqlitePersistenceError,
} from "../../../../src/infrastructure/persistence/sqlite/validation/sqlite-persistence-error.js";

describe("parseJsonPayload", () => {
  const context = {
    entity: "project" as const,
    rowId: "project-001",
  };

  it("parses valid JSON without asserting a domain type", () => {
    const parsed = parseJsonPayload(
      '{"id":"project-001","name":"Solar Project"}',
      context,
    );

    expect(parsed).toEqual({
      id: "project-001",
      name: "Solar Project",
    });
  });

  it("rejects malformed JSON with row context", () => {
    try {
      parseJsonPayload(
        '{"id":',
        context,
      );

      throw new Error("Expected parsing to fail.");
    } catch (error) {
      expect(error).toBeInstanceOf(SqlitePersistenceError);
      expect(error).toMatchObject({
        entity: "project",
        rowId: "project-001",
        path: "$",
        message:
          'Invalid persisted project "project-001" at $: ' +
          "Stored payload is not valid JSON.",
      });
    }
  });

  it("rejects non-string database payloads", () => {
    expect(() => parseJsonPayload(
      null,
      context,
    )).toThrowError(
      "Expected the database payload to be a string.",
    );
  });
});
