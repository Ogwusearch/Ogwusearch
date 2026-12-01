import { describe, expect, it } from "vitest";
import {
  solveLinearDcCircuit,
  type CircuitDefinition,
} from "../index.js";

describe("linear DC solver numerical stress tests", () => {
  it("satisfies KCL at every non-reference node in a multi-source circuit", () => {
    const circuit: CircuitDefinition = {
      id: "multi-source-kcl",
      nodes: [
        { id: "ground", isReference: true },
        { id: "input-a" },
        { id: "input-b" },
        { id: "output" },
      ],
      components: [
        {
          id: "v1",
          kind: "voltage-source",
          terminals: { positive: "input-a", negative: "ground" },
          parameters: { voltageVolts: 12 },
        },
        {
          id: "v2",
          kind: "voltage-source",
          terminals: { positive: "input-b", negative: "ground" },
          parameters: { voltageVolts: 5 },
        },
        {
          id: "r1",
          kind: "resistor",
          terminals: { positive: "input-a", negative: "output" },
          parameters: { resistanceOhms: 1000 },
        },
        {
          id: "r2",
          kind: "resistor",
          terminals: { positive: "output", negative: "input-b" },
          parameters: { resistanceOhms: 2000 },
        },
        {
          id: "r3",
          kind: "resistor",
          terminals: { positive: "output", negative: "ground" },
          parameters: { resistanceOhms: 1000 },
        },
        {
          id: "i1",
          kind: "current-source",
          terminals: { positive: "ground", negative: "output" },
          parameters: { currentAmps: 0.001 },
        },
      ],
    };

    const result = solveLinearDcCircuit(circuit);

    expect(result.success, JSON.stringify(result)).toBe(true);
    if (!result.success) return;

    const currents = result.analysis.branchResults;

    // Positive branch current flows from positive terminal to negative.
    const nodeCurrents = new Map<string, number>([
      ["input-a", 0],
      ["input-b", 0],
      ["output", 0],
    ]);

    for (const component of circuit.components) {
      const current = currents[component.id]!.currentAmps;
      const positive = component.terminals.positive;
      const negative = component.terminals.negative;

      if (nodeCurrents.has(positive)) {
        nodeCurrents.set(positive, nodeCurrents.get(positive)! + current);
      }

      if (nodeCurrents.has(negative)) {
        nodeCurrents.set(negative, nodeCurrents.get(negative)! - current);
      }
    }

    for (const [nodeId, netCurrent] of nodeCurrents) {
      expect(
        Math.abs(netCurrent),
        `KCL residual at ${nodeId}: ${netCurrent} A`,
      ).toBeLessThan(1e-12);
    }
  });

  it("solves a circuit with a negative current source", () => {
    const circuit: CircuitDefinition = {
      id: "negative-current-source",
      nodes: [
        { id: "ground", isReference: true },
        { id: "out" },
      ],
      components: [
        {
          id: "i1",
          kind: "current-source",
          terminals: {
            positive: "ground",
            negative: "out",
          },
          parameters: { currentAmps: 0.002 },
        },
        {
          id: "r1",
          kind: "resistor",
          terminals: {
            positive: "out",
            negative: "ground",
          },
          parameters: { resistanceOhms: 1000 },
        },
      ],
    };

    const result = solveLinearDcCircuit(circuit);

    expect(result.success).toBe(true);
    if (!result.success) return;

    expect(result.analysis.nodeVoltages.out).toBeCloseTo(2, 10);
    expect(result.analysis.branchResults.r1!.currentAmps)
      .toBeCloseTo(0.002, 10);
  });

  it("rejects a current-source RHS that overflows during assembly", () => {
    const circuit: CircuitDefinition = {
      id: "current-source-overflow",
      nodes: [
        { id: "ground", isReference: true },
        { id: "out" },
      ],
      components: [
        {
          id: "i1",
          kind: "current-source",
          terminals: {
            positive: "ground",
            negative: "out",
          },
          parameters: { currentAmps: Number.MAX_VALUE },
        },
        {
          id: "i2",
          kind: "current-source",
          terminals: {
            positive: "ground",
            negative: "out",
          },
          parameters: { currentAmps: Number.MAX_VALUE },
        },
        {
          id: "r1",
          kind: "resistor",
          terminals: {
            positive: "out",
            negative: "ground",
          },
          parameters: { resistanceOhms: 1000 },
        },
      ],
    };

    const result = solveLinearDcCircuit(circuit);

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors[0]!.code).toBe("NUMERICAL_FAILURE");
  });

  it("rejects conductance accumulation that overflows the matrix", () => {
    const circuit: CircuitDefinition = {
      id: "conductance-assembly-overflow",
      nodes: [
        { id: "ground", isReference: true },
        { id: "out" },
      ],
      components: [
        {
          id: "r1",
          kind: "resistor",
          terminals: {
            positive: "out",
            negative: "ground",
          },
          parameters: { resistanceOhms: 1e-308 },
        },
        {
          id: "r2",
          kind: "resistor",
          terminals: {
            positive: "out",
            negative: "ground",
          },
          parameters: { resistanceOhms: 1e-308 },
        },
        {
          id: "v1",
          kind: "voltage-source",
          terminals: {
            positive: "out",
            negative: "ground",
          },
          parameters: { voltageVolts: 1 },
        },
      ],
    };

    const result = solveLinearDcCircuit(circuit);

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.errors[0]!.code).toBe("NUMERICAL_FAILURE");
  });

  it("rejects non-finite derived power for an extreme finite voltage", () => {
    const circuit: CircuitDefinition = {
      id: "extreme-voltage",
      nodes: [
        { id: "ground", isReference: true },
        { id: "out" },
      ],
      components: [
        {
          id: "v1",
          kind: "voltage-source",
          terminals: {
            positive: "out",
            negative: "ground",
          },
          parameters: { voltageVolts: Number.MAX_VALUE },
        },
        {
          id: "r1",
          kind: "resistor",
          terminals: {
            positive: "out",
            negative: "ground",
          },
          parameters: { resistanceOhms: 1 },
        },
      ],
    };

    const result = solveLinearDcCircuit(circuit);

    expect(result.success).toBe(false);
  });
});
