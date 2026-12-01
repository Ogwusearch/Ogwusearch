import { describe, expect, it } from "vitest";

import {
  equilibrateMatrix,
  estimateConditionInfinity,
  factorizeLu,
  matrixInfinityNorm,
  scaleRightHandSide,
  solveFactoredSystem,
  solveFactoredSystems,
} from "../analysis/linear-algebra.js";

describe("P0.3.6.4A — independent linear algebra primitives", () => {
  it("computes the matrix infinity norm", () => {
    const result = matrixInfinityNorm([
      [1, -2],
      [3, 4],
    ]);

    expect(result).toBe(7);
  });

  it("rejects invalid matrices in the norm calculation", () => {
    expect(matrixInfinityNorm([])).toBeUndefined();
    expect(matrixInfinityNorm([[1, 2]])).toBeUndefined();
    expect(
      matrixInfinityNorm([
        [1, Number.NaN],
        [0, 1],
      ]),
    ).toBeUndefined();
  });

  it("equilibrates rows and columns and retains scale factors", () => {
    const result = equilibrateMatrix([
      [100, 0],
      [0, 0.01],
    ]);

    expect(result).toBeDefined();
    expect(result!.matrix).toEqual([
      [1, 0],
      [0, 1],
    ]);

    expect(result!.rowScales).toEqual([
      0.01,
      100,
    ]);

    expect(result!.columnScales).toEqual([1, 1]);
  });

  it("rejects zero rows and zero columns during equilibration", () => {
    expect(
      equilibrateMatrix([
        [1, 0],
        [0, 0],
      ]),
    ).toBeUndefined();

    expect(
      equilibrateMatrix([
        [1, 0],
        [2, 0],
      ]),
    ).toBeUndefined();
  });

  it("applies row scaling to the right-hand side", () => {
    const result = scaleRightHandSide(
      [100, 0.02],
      [0.01, 100],
    );

    expect(result).toEqual([1, 2]);
  });

  it("rejects invalid right-hand-side scaling inputs", () => {
    expect(scaleRightHandSide([1], [1, 2])).toBeUndefined();
    expect(scaleRightHandSide([1], [Number.NaN])).toBeUndefined();
  });

  it("factorizes and solves a system requiring row pivoting", () => {
    const factorization = factorizeLu([
      [0, 2],
      [1, 3],
    ]);

    expect(factorization).toBeDefined();

    const result = solveFactoredSystem(
      factorization!,
      [4, 7],
    );

    expect(result).toBeDefined();
    expect(result![0]).toBeCloseTo(1, 12);
    expect(result![1]).toBeCloseTo(2, 12);
  });

  it("solves multiple right-hand sides using one factorization", () => {
    const factorization = factorizeLu([
      [4, 1],
      [2, 3],
    ]);

    expect(factorization).toBeDefined();

    const result = solveFactoredSystems(
      factorization!,
      [
        [1, 2],
        [1, 0],
      ],
    );

    expect(result).toBeDefined();
    expect(result![0]![0]).toBeCloseTo(0.2, 12);
    expect(result![1]![0]).toBeCloseTo(0.2, 12);
    expect(result![0]![1]).toBeCloseTo(0.6, 12);
    expect(result![1]![1]).toBeCloseTo(-0.4, 12);
  });

  it("does not mutate the input matrix during factorization", () => {
    const input = [
      [0, 2],
      [1, 3],
    ];
    const before = input.map((row) => [...row]);

    factorizeLu(input);

    expect(input).toEqual(before);
  });

  it("rejects exactly singular matrices", () => {
    expect(
      factorizeLu([
        [1, 2],
        [2, 4],
      ]),
    ).toBeUndefined();
  });

  it("rejects malformed and non-finite factorization inputs", () => {
    expect(factorizeLu([])).toBeUndefined();
    expect(factorizeLu([[1, 2]])).toBeUndefined();

    expect(
      factorizeLu([
        [1, 0],
        [0, Number.POSITIVE_INFINITY],
      ]),
    ).toBeUndefined();
  });

  it("computes a known infinity-norm condition number", () => {
    const result = estimateConditionInfinity([
      [1, 0],
      [0, 0.001],
    ]);

    expect(result).toBeDefined();
    expect(result!.matrixInfinityNorm).toBeCloseTo(1, 12);
    expect(result!.inverseInfinityNorm).toBeCloseTo(1000, 8);
    expect(result!.conditionInfinity).toBeCloseTo(1000, 8);
  });

  it("computes condition number 1 for the identity matrix", () => {
    const result = estimateConditionInfinity([
      [1, 0],
      [0, 1],
    ]);

    expect(result).toBeDefined();
    expect(result!.conditionInfinity).toBe(1);
  });

  it("does not report a condition number for a singular matrix", () => {
    expect(
      estimateConditionInfinity([
        [1, 2],
        [2, 4],
      ]),
    ).toBeUndefined();
  });
});


describe("P0.3.6.4B — independent numerical verification", () => {
  function infinityNormOfVector(values: number[]): number {
    return Math.max(0, ...values.map((value) => Math.abs(value)));
  }

  function independentlyComputedBackwardError(
    matrix: number[][],
    solution: number[],
    rhs: number[],
  ): number {
    const residual = matrix.map((row, rowIndex) => {
      const calculated = row.reduce(
        (sum, coefficient, columnIndex) =>
          sum + coefficient * solution[columnIndex]!,
        0,
      );

      return rhs[rowIndex]! - calculated;
    });

    const matrixNorm = Math.max(
      ...matrix.map((row) =>
        row.reduce((sum, value) => sum + Math.abs(value), 0),
      ),
    );

    const denominator =
      matrixNorm * infinityNormOfVector(solution) +
      infinityNormOfVector(rhs);

    return denominator === 0
      ? infinityNormOfVector(residual)
      : infinityNormOfVector(residual) / denominator;
  }

  it("solves systems requiring different row-pivot permutations", () => {
    const cases = [
      {
        matrix: [
          [0, 2],
          [1, 3],
        ],
        expected: [2, -1],
        rhs: [-2, -1],
      },
      {
        matrix: [
          [0, 1, 0],
          [0, 0, 2],
          [3, 0, 0],
        ],
        expected: [1, 2, 3],
        rhs: [2, 6, 3],
      },
    ];

    for (const testCase of cases) {
      const factorization = factorizeLu(testCase.matrix);
      expect(factorization).toBeDefined();

      const solution = solveFactoredSystem(
        factorization!,
        testCase.rhs,
      );

      expect(solution).toBeDefined();

      solution!.forEach((value, index) => {
        expect(value).toBeCloseTo(testCase.expected[index]!, 11);
      });
    }
  });

  it("recovers the original solution after row and column equilibration", () => {
    const matrix = [
      [4, 1],
      [2, 3],
    ];
    const expected = [2, -1];
    const rhs = [7, 1];

    const equilibrated = equilibrateMatrix(matrix);
    expect(equilibrated).toBeDefined();

    const scaledRhs = scaleRightHandSide(
      rhs,
      equilibrated!.rowScales,
    );
    expect(scaledRhs).toBeDefined();

    const factorization = factorizeLu(equilibrated!.matrix);
    expect(factorization).toBeDefined();

    const scaledSolution = solveFactoredSystem(
      factorization!,
      scaledRhs!,
    );
    expect(scaledSolution).toBeDefined();

    // A_hat = Dr * A * Dc and A_hat * y = Dr * b.
    // Recover the original unknown using x = Dc * y.
    const recovered = scaledSolution!.map(
      (value, index) =>
        equilibrated!.columnScales[index]! * value,
    );

    recovered.forEach((value, index) => {
      expect(value).toBeCloseTo(expected[index]!, 11);
    });
  });

  it("produces a small independently calculated backward error", () => {
    const matrix = [
      [4, 1],
      [2, 3],
    ];
    const expected = [2, -1];
    const rhs = [7, 1];

    const factorization = factorizeLu(matrix);
    expect(factorization).toBeDefined();

    const solution = solveFactoredSystem(factorization!, rhs);
    expect(solution).toBeDefined();

    const backwardError = independentlyComputedBackwardError(
      matrix,
      solution!,
      rhs,
    );

    expect(Number.isFinite(backwardError)).toBe(true);
    expect(backwardError).toBeLessThanOrEqual(1e-14);
  });

  it("matches an independently known infinity-norm condition number", () => {
    // ||A||∞ = 7; ||A^-1||∞ = 3; condition number = 21.
    const matrix = [
      [1, 2],
      [3, 4],
    ];

    const condition = estimateConditionInfinity(matrix);
    expect(condition).toBeDefined();
    expect(condition!.matrixInfinityNorm).toBeCloseTo(7, 12);
    expect(condition!.inverseInfinityNorm).toBeCloseTo(3, 12);
    expect(condition!.conditionInfinity).toBeCloseTo(21, 10);
  });

  it("equilibrates a strongly scaled diagonal system without changing its solution", () => {
    const matrix = [
      [1e-12, 0],
      [0, 1e12],
    ];
    const expected = [3, -2];
    const rhs = [3e-12, -2e12];

    const equilibrated = equilibrateMatrix(matrix);
    expect(equilibrated).toBeDefined();

    const scaledRhs = scaleRightHandSide(
      rhs,
      equilibrated!.rowScales,
    );
    expect(scaledRhs).toBeDefined();

    const factorization = factorizeLu(equilibrated!.matrix);
    expect(factorization).toBeDefined();

    const scaledSolution = solveFactoredSystem(
      factorization!,
      scaledRhs!,
    );
    expect(scaledSolution).toBeDefined();

    const recovered = scaledSolution!.map(
      (value, index) =>
        equilibrated!.columnScales[index]! * value,
    );

    recovered.forEach((value, index) => {
      expect(value).toBeCloseTo(expected[index]!, 10);
    });
  });

  it("reports a large condition number for a strongly scaled diagonal matrix", () => {
    const condition = estimateConditionInfinity([
      [1, 0],
      [0, 1e-10],
    ]);

    expect(condition).toBeDefined();
    expect(condition!.conditionInfinity).toBeCloseTo(1e10, 5);
  });
});

describe("P0.3.6.4C — numerical safety and edge cases", () => {
  it("rejects empty and malformed matrices", () => {
    expect(matrixInfinityNorm([])).toBeUndefined();
    expect(factorizeLu([])).toBeUndefined();
    expect(factorizeLu([[]])).toBeUndefined();
    expect(factorizeLu([[1, 2], [3]])).toBeUndefined();
    expect(factorizeLu([[1, Number.NaN]])).toBeUndefined();
    expect(factorizeLu([[1, Number.POSITIVE_INFINITY]])).toBeUndefined();
  });

  it("rejects right-hand sides with invalid dimensions", () => {
    const factorization = factorizeLu([
      [2, 1],
      [1, 3],
    ]);

    expect(factorization).toBeDefined();

    expect(
      solveFactoredSystem(factorization!, []),
    ).toBeUndefined();

    expect(
      solveFactoredSystem(factorization!, [1]),
    ).toBeUndefined();

    expect(
      solveFactoredSystem(factorization!, [1, 2, 3]),
    ).toBeUndefined();
  });

  it("rejects empty and ragged multiple-RHS matrices", () => {
    const factorization = factorizeLu([
      [2, 1],
      [1, 3],
    ]);

    expect(factorization).toBeDefined();

    expect(
      solveFactoredSystems(factorization!, [[], []]),
    ).toBeUndefined();

    expect(
      solveFactoredSystems(factorization!, [[1], [1, 2]]),
    ).toBeUndefined();

    expect(
      solveFactoredSystems(factorization!, [[1], [Number.NaN]]),
    ).toBeUndefined();
  });

  it("fails safely when equilibration requires an unrepresentable scale", () => {
    expect(
      equilibrateMatrix([[Number.MIN_VALUE]]),
    ).toBeUndefined();
  });

  it("rejects non-finite values produced during LU elimination", () => {
    // Finite inputs can still overflow during elimination:
    // (-1e308) - (1 * 1e308) = -Infinity.
    const matrix = [
      [1e308, 1e308],
      [1e308, -1e308],
    ];

    expect(
      matrix.flat().every(Number.isFinite),
    ).toBe(true);

    expect(factorizeLu(matrix)).toBeUndefined();
  });

  it("does not mutate matrices during equilibration or condition estimation", () => {
    const matrix = [
      [4, 1],
      [2, 3],
    ];

    const original = matrix.map((row) => [...row]);

    expect(equilibrateMatrix(matrix)).toBeDefined();
    expect(estimateConditionInfinity(matrix)).toBeDefined();

    expect(matrix).toEqual(original);
  });

  it("does not mutate right-hand sides during solving", () => {
    const matrix = [
      [2, 1],
      [1, 3],
    ];

    const rhs = [5, 7];
    const originalRhs = [...rhs];

    const factorization = factorizeLu(matrix);
    expect(factorization).toBeDefined();

    expect(
      solveFactoredSystem(factorization!, rhs),
    ).toBeDefined();

    expect(rhs).toEqual(originalRhs);
  });

  it("rejects non-finite and invalid condition-estimation inputs", () => {
    expect(
      estimateConditionInfinity([]),
    ).toBeUndefined();

    expect(
      estimateConditionInfinity([[Number.NaN]]),
    ).toBeUndefined();

    expect(
      estimateConditionInfinity([[Number.POSITIVE_INFINITY]]),
    ).toBeUndefined();
  });

  it("handles a moderately sized diagonal matrix without invalid results", () => {
    const size = 128;
    const matrix = Array.from(
      { length: size },
      (_, row) =>
        Array.from(
          { length: size },
          (_, column) => row === column ? 2 : 0,
        ),
    );

    const norm = matrixInfinityNorm(matrix);
    expect(norm).toBe(2);

    const equilibrated = equilibrateMatrix(matrix);
    expect(equilibrated).toBeDefined();

    expect(
      equilibrated!.matrix.every((row) =>
        row.every(Number.isFinite),
      ),
    ).toBe(true);
  });
});
