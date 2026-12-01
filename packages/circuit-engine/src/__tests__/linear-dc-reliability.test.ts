import { describe, expect, it } from "vitest";
import {
  solveLinearDcCircuit,
  type CircuitDefinition,
} from "../index.js";

function createNearSingularCircuit(
  leakageResistance: number,
): CircuitDefinition {
  return {
    id: `near-singular-${leakageResistance}`,
    nodes: [
      { id: "ground", isReference: true },
      { id: "a" },
      { id: "b" },
    ],
    components: [
      {
        id: "r-link",
        kind: "resistor",
        terminals: {
          positive: "a",
          negative: "b",
        },
        parameters: {
          resistanceOhms: 1,
        },
      },
      {
        id: "r-leak",
        kind: "resistor",
        terminals: {
          positive: "a",
          negative: "ground",
        },
        parameters: {
          resistanceOhms: leakageResistance,
        },
      },
      {
        id: "i1",
        kind: "current-source",
        terminals: {
          positive: "ground",
          negative: "b",
        },
        parameters: {
          currentAmps: 0.001,
        },
      },
    ],
  };
}

function createVoltageSourceCircuit(
  firstVoltage: number,
  secondVoltage: number,
): CircuitDefinition {
  return {
    id: "source-classification",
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
        parameters: {
          voltageVolts: firstVoltage,
        },
      },
      {
        id: "v2",
        kind: "voltage-source",
        terminals: {
          positive: "out",
          negative: "ground",
        },
        parameters: {
          voltageVolts: secondVoltage,
        },
      },
    ],
  };
}

function normalizedKclResiduals(
  circuit: CircuitDefinition,
  currents: Record<string, number>,
): number[] {
  const net = new Map<string, number>();
  const magnitude = new Map<string, number>();

  for (const node of circuit.nodes) {
    net.set(node.id, 0);
    magnitude.set(node.id, 0);
  }

  for (const component of circuit.components) {
    const current = currents[component.id]!;
    const positive = component.terminals.positive;
    const negative = component.terminals.negative;

    net.set(positive, net.get(positive)! + current);
    net.set(negative, net.get(negative)! - current);

    magnitude.set(
      positive,
      magnitude.get(positive)! + Math.abs(current),
    );

    magnitude.set(
      negative,
      magnitude.get(negative)! + Math.abs(current),
    );
  }

  return circuit.nodes
    .filter((node) => node.isReference !== true)
    .map((node) => {
      const denominator = magnitude.get(node.id)!;

      return denominator === 0
        ? 0
        : Math.abs(net.get(node.id)!) / denominator;
    });
}

function normalizedPowerResidual(
  powers: number[],
): number {
  const totalPower = powers.reduce(
    (sum, value) => sum + value,
    0,
  );

  const absolutePower = powers.reduce(
    (sum, value) => sum + Math.abs(value),
    0,
  );

  return absolutePower === 0
    ? Math.abs(totalPower) === 0 ? 0 : Infinity
    : Math.abs(totalPower) / absolutePower;
}

describe("P0.3.6.2 — numerical reliability regression tests", () => {
  it("rejects an unreliable near-singular solution", () => {
    const circuit = createNearSingularCircuit(1e12);
    const result = solveLinearDcCircuit(circuit);

    if (!result.success) {
      expect(result.errors[0]!.code)
        .toBe("NUMERICALLY_UNRESOLVED");
      return;
    }

    const voltageA = result.analysis.nodeVoltages.a!;
    const expectedVoltageA = 1e9;

    const relativeVoltageError =
      Math.abs(voltageA - expectedVoltageA) /
      expectedVoltageA;

    const kclResiduals = normalizedKclResiduals(
      circuit,
      Object.fromEntries(
        Object.entries(result.analysis.branchResults).map(
          ([id, branch]) => [id, branch.currentAmps],
        ),
      ),
    );

    const powerResidual = normalizedPowerResidual(
      Object.values(result.analysis.branchResults).map(
        (branch) => branch.powerWatts,
      ),
    );

    expect(relativeVoltageError).toBeLessThanOrEqual(1e-8);
    expect(Math.max(...kclResiduals)).toBeLessThanOrEqual(1e-8);
    expect(powerResidual).toBeLessThanOrEqual(1e-8);
  });

  it("classifies a disconnected floating node as underdetermined", () => {
    const circuit: CircuitDefinition = {
      id: "disconnected-node",
      nodes: [
        { id: "ground", isReference: true },
        { id: "floating" },
      ],
      components: [],
    };

    const result = solveLinearDcCircuit(circuit);

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.errors[0]!.code)
        .toBe("UNDERDETERMINED_SYSTEM");
    }
  });

  it("classifies contradictory ideal voltage sources as inconsistent", () => {
    const result = solveLinearDcCircuit(
      createVoltageSourceCircuit(5, 10),
    );

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.errors[0]!.code)
        .toBe("INCONSISTENT_SYSTEM");
    }
  });

  it("classifies redundant consistent ideal voltage sources as underdetermined", () => {
    const result = solveLinearDcCircuit(
      createVoltageSourceCircuit(5, 5),
    );

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.errors[0]!.code)
        .toBe("UNDERDETERMINED_SYSTEM");
    }
  });

  it("rejects an extra terminal on a resistor", () => {
    const circuit: CircuitDefinition = {
      id: "extra-resistor-terminal",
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
          parameters: {
            voltageVolts: 12,
          },
        },
        {
          id: "r1",
          kind: "resistor",
          terminals: {
            positive: "out",
            negative: "ground",
            case: "ground",
          },
          parameters: {
            resistanceOhms: 1000,
          },
        },
      ],
    };

    const result = solveLinearDcCircuit(circuit);

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.errors[0]!.code)
        .toBe("INVALID_COMPONENT_TERMINALS");
    }
  });

  it("rejects an extra terminal on an independent voltage source", () => {
    const circuit: CircuitDefinition = {
      id: "extra-voltage-source-terminal",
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
            case: "ground",
          },
          parameters: {
            voltageVolts: 12,
          },
        },
        {
          id: "r1",
          kind: "resistor",
          terminals: {
            positive: "out",
            negative: "ground",
          },
          parameters: {
            resistanceOhms: 1000,
          },
        },
      ],
    };

    const result = solveLinearDcCircuit(circuit);

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.errors[0]!.code)
        .toBe("INVALID_COMPONENT_TERMINALS");
    }
  });

  it("rejects an extra terminal on an independent current source", () => {
    const circuit: CircuitDefinition = {
      id: "extra-current-source-terminal",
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
            case: "ground",
          },
          parameters: {
            currentAmps: 0.002,
          },
        },
        {
          id: "r1",
          kind: "resistor",
          terminals: {
            positive: "out",
            negative: "ground",
          },
          parameters: {
            resistanceOhms: 1000,
          },
        },
      ],
    };

    const result = solveLinearDcCircuit(circuit);

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.errors[0]!.code)
        .toBe("INVALID_COMPONENT_TERMINALS");
    }
  });
});
