import type { CircuitDefinition } from "../contracts/circuit.js";
import {
  equilibrateMatrix,
  estimateConditionInfinity,
  factorizeLu,
  scaleRightHandSide,
  solveFactoredSystem,
} from "./linear-algebra.js";
import { validateCircuit } from "../validation/validate-circuit.js";

export type LinearDcSolverErrorCode =
  | "INVALID_CIRCUIT"
  | "REFERENCE_NODE_COUNT"
  | "UNSUPPORTED_COMPONENT"
  | "INVALID_COMPONENT_TERMINALS"
  | "INVALID_COMPONENT_PARAMETER"
  | "SINGULAR_SYSTEM"
  | "INCONSISTENT_SYSTEM"
  | "UNDERDETERMINED_SYSTEM"
  | "NUMERICALLY_UNRESOLVED"
  | "NON_FINITE_RESULT"
  | "NUMERICAL_FAILURE";

export interface LinearDcSolverError {
  readonly code: LinearDcSolverErrorCode;
  readonly message: string;
  readonly path?: string;
}

export interface CircuitBranchResult {
  readonly voltageVolts: number;
  readonly currentAmps: number;
  readonly powerWatts: number;
}

export interface LinearDcAnalysis {
  readonly referenceNodeId: string;
  readonly nodeVoltages: Readonly<Record<string, number>>;
  readonly branchResults: Readonly<Record<string, CircuitBranchResult>>;
}

export type LinearDcSolverResult =
  | {
      readonly success: true;
      readonly analysis: LinearDcAnalysis;
      readonly errors: readonly [];
    }
  | {
      readonly success: false;
      readonly errors: readonly LinearDcSolverError[];
    };

interface ResistorModel {
  readonly id: string;
  readonly positive: string;
  readonly negative: string;
  readonly resistance: number;
}

interface CurrentSourceModel {
  readonly id: string;
  readonly positive: string;
  readonly negative: string;
  readonly current: number;
}

interface CapacitorModel {
  readonly id: string;
  readonly positive: string;
  readonly negative: string;
}

interface VoltageSourceModel {
  readonly id: string;
  readonly positive: string;
  readonly negative: string;
  readonly voltage: number;
}

function setOwnProperty<T>(
  target: Record<string, T>,
  key: string,
  value: T,
): void {
  Object.defineProperty(target, key, {
    value,
    enumerable: true,
    configurable: true,
    writable: true,
  });
}

function failure(
  code: LinearDcSolverErrorCode,
  message: string,
  path?: string,
): LinearDcSolverResult {
  const error: LinearDcSolverError = path === undefined
    ? { code, message }
    : { code, message, path };

  return { success: false, errors: [error] };
}

function numericParameter(
  circuit: CircuitDefinition,
  componentId: string,
  parameter: string,
): number | undefined {
  const component = circuit.components.find(
    (item) => item.id === componentId,
  );
  const value = component?.parameters[parameter];

  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

function solveLinearSystem(
  input: readonly (readonly number[])[],
  inputRightHandSide: readonly number[],
): number[] | undefined {
  if (
    input.length === 0 ||
    inputRightHandSide.length !== input.length ||
    !input.every(
      (row) =>
        row.length === input.length &&
        row.every(Number.isFinite),
    ) ||
    !inputRightHandSide.every(Number.isFinite)
  ) {
    return undefined;
  }

  const matrix = input.map((row) => [...row]);
  const rhs = [...inputRightHandSide];

  const equilibration = equilibrateMatrix(matrix);
  if (!equilibration) return undefined;

  const scaledRhs = scaleRightHandSide(
    rhs,
    equilibration.rowScales,
  );
  if (!scaledRhs) return undefined;

  const factorization = factorizeLu(equilibration.matrix);
  if (!factorization) return undefined;

  const scaledSolution = solveFactoredSystem(
    factorization,
    scaledRhs,
  );

  if (!scaledSolution || !scaledSolution.every(Number.isFinite)) {
    return undefined;
  }

  const condition = estimateConditionInfinity(
    equilibration.matrix,
  );

  if (
    !condition ||
    !Number.isFinite(condition.conditionInfinity) ||
    condition.conditionInfinity < 1
  ) {
    return undefined;
  }

  let backwardError = 0;

  for (let rowIndex = 0; rowIndex < matrix.length; rowIndex += 1) {
    const row = equilibration.matrix[rowIndex]!;
    const rightHandSide = scaledRhs[rowIndex]!;

    const products = row.map(
      (coefficient, columnIndex) =>
        coefficient * scaledSolution[columnIndex]!,
    );

    if (!products.every(Number.isFinite)) return undefined;

    const scale = Math.max(
      Math.abs(rightHandSide),
      ...products.map(Math.abs),
    );

    if (scale === 0) continue;

    const normalizedRhs = rightHandSide / scale;
    const normalizedProducts = products.map(
      (value) => value / scale,
    );

    const residual = Math.abs(
      normalizedProducts.reduce((sum, value) => sum + value, 0)
      - normalizedRhs,
    );

    const denominator =
      Math.abs(normalizedRhs) +
      normalizedProducts.reduce(
        (sum, value) => sum + Math.abs(value),
        0,
      );

    if (denominator === 0) continue;

    const rowError = residual / denominator;
    if (!Number.isFinite(rowError)) return undefined;

    backwardError = Math.max(backwardError, rowError);
  }

  // Account for floating-point rounding even when the computed
  // backward residual is zero or exceptionally small.
  const roundoffAllowance =
    16 * Number.EPSILON * matrix.length;

  const estimatedForwardError =
    condition.conditionInfinity *
    (backwardError + roundoffAllowance);

  if (
    !Number.isFinite(estimatedForwardError) ||
    estimatedForwardError > 1e-8
  ) {
    return undefined;
  }

  // Recover original MNA unknowns: x = Dc * y.
  const solution = scaledSolution.map(
    (value, index) =>
      value * equilibration.columnScales[index]!,
  );

  return solution.every(Number.isFinite)
    ? solution
    : undefined;
}


/**
 * Checks the backward residual of the computed solution against
 * the original, unmodified MNA system.
 *
 * Each equation is normalized by its largest absolute term so
 * the residual calculation does not unnecessarily overflow.
 */
function hasAcceptableResidual(
  matrix: readonly (readonly number[])[],
  rhs: readonly number[],
  solution: readonly number[],
): boolean {
  const tolerance = 1e-10;

  if (
    matrix.length !== rhs.length ||
    matrix.length !== solution.length ||
    !solution.every(Number.isFinite)
  ) {
    return false;
  }

  for (let rowIndex = 0; rowIndex < matrix.length; rowIndex += 1) {
    const row = matrix[rowIndex]!;
    const rightHandSide = rhs[rowIndex]!;

    if (
      row.length !== solution.length ||
      !row.every(Number.isFinite) ||
      !Number.isFinite(rightHandSide)
    ) {
      return false;
    }

    const products: number[] = [];
    let scale = Math.abs(rightHandSide);

    for (let column = 0; column < row.length; column += 1) {
      const product = row[column]! * solution[column]!;

      if (!Number.isFinite(product)) return false;

      products.push(product);
      scale = Math.max(scale, Math.abs(product));
    }

    if (scale === 0) continue;

    let normalizedSum = 0;
    let normalizedMagnitude = Math.abs(rightHandSide / scale);

    for (const product of products) {
      const normalizedProduct = product / scale;
      normalizedSum += normalizedProduct;
      normalizedMagnitude += Math.abs(normalizedProduct);
    }

    const normalizedRightHandSide = rightHandSide / scale;
    const residual = Math.abs(
      normalizedSum - normalizedRightHandSide,
    );

    if (
      !Number.isFinite(residual) ||
      !Number.isFinite(normalizedMagnitude) ||
      residual > tolerance * normalizedMagnitude
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Solves linear DC circuits containing resistors and independent ideal
 * DC voltage/current sources.
 *
 * Current source direction is positive terminal -> negative terminal.
 * Voltage source polarity is V(positive) - V(negative) = voltageVolts.
 * Resistor resistance is provided through resistanceOhms.
 */

interface NumericalRankAssessment {
  readonly rank: number;
  readonly ambiguous: boolean;
}

type LinearSystemClassification =
  | "UNIQUE"
  | "INCONSISTENT_SYSTEM"
  | "UNDERDETERMINED_SYSTEM"
  | "NUMERICALLY_UNRESOLVED";

/**
 * Estimates numerical rank after row and column equilibration.
 *
 * This is a floating-point diagnostic, not an exact symbolic rank
 * computation. Ambiguous pivots cause fail-closed behavior.
 */
function estimateNumericalRank(
  input: readonly (readonly number[])[],
): NumericalRankAssessment {
  const rowCount = input.length;
  const columnCount = rowCount === 0 ? 0 : input[0]!.length;

  if (rowCount === 0 || columnCount === 0) {
    return { rank: 0, ambiguous: false };
  }

  if (
    input.some(
      (row) =>
        row.length !== columnCount ||
        !row.every(Number.isFinite),
    )
  ) {
    return { rank: 0, ambiguous: true };
  }

  const work = input.map((row) => [...row]);

  // Row equilibration.
  for (let row = 0; row < rowCount; row += 1) {
    let scale = 0;

    for (let column = 0; column < columnCount; column += 1) {
      scale = Math.max(scale, Math.abs(work[row]![column]!));
    }

    if (scale === 0) continue;

    for (let column = 0; column < columnCount; column += 1) {
      work[row]![column] = work[row]![column]! / scale;
    }
  }

  // Column equilibration.
  for (let column = 0; column < columnCount; column += 1) {
    let scale = 0;

    for (let row = 0; row < rowCount; row += 1) {
      scale = Math.max(scale, Math.abs(work[row]![column]!));
    }

    if (scale === 0) continue;

    for (let row = 0; row < rowCount; row += 1) {
      work[row]![column] = work[row]![column]! / scale;
    }
  }

  const dimension = Math.max(rowCount, columnCount);
  const rankTolerance = 64 * Number.EPSILON * dimension;
  const ambiguityTolerance = 16 * rankTolerance;

  let rank = 0;
  const maximumPivots = Math.min(rowCount, columnCount);

  for (let pivotIndex = 0; pivotIndex < maximumPivots; pivotIndex += 1) {
    let pivotRow = pivotIndex;
    let pivotColumn = pivotIndex;
    let largest = 0;

    // Complete pivot search.
    for (let row = pivotIndex; row < rowCount; row += 1) {
      for (
        let column = pivotIndex;
        column < columnCount;
        column += 1
      ) {
        const candidate = Math.abs(work[row]![column]!);

        if (candidate > largest) {
          largest = candidate;
          pivotRow = row;
          pivotColumn = column;
        }
      }
    }

    if (largest === 0) {
      return { rank, ambiguous: false };
    }

    if (largest <= ambiguityTolerance) {
      return { rank, ambiguous: true };
    }

    [work[pivotIndex], work[pivotRow]] = [
      work[pivotRow]!,
      work[pivotIndex]!,
    ];

    // Swap complete columns.
    for (let row = 0; row < rowCount; row += 1) {
      [work[row]![pivotIndex], work[row]![pivotColumn]] = [
        work[row]![pivotColumn]!,
        work[row]![pivotIndex]!,
      ];
    }

    const pivot = work[pivotIndex]![pivotIndex]!;

    if (!Number.isFinite(pivot) || Math.abs(pivot) <= rankTolerance) {
      return { rank, ambiguous: true };
    }

    // Eliminate rows below the pivot.
    for (let row = pivotIndex + 1; row < rowCount; row += 1) {
      const factor = work[row]![pivotIndex]! / pivot;

      if (!Number.isFinite(factor)) {
        return { rank, ambiguous: true };
      }

      work[row]![pivotIndex] = 0;

      for (
        let column = pivotIndex + 1;
        column < columnCount;
        column += 1
      ) {
        const updated =
          work[row]![column]! -
          factor * work[pivotIndex]![column]!;

        if (!Number.isFinite(updated)) {
          return { rank, ambiguous: true };
        }

        work[row]![column] = updated;
      }
    }

    rank += 1;
  }

  return { rank, ambiguous: false };
}

function classifyLinearSystem(
  matrix: readonly (readonly number[])[],
  rhs: readonly number[],
): LinearSystemClassification {
  if (
    matrix.length === 0 ||
    matrix.length !== rhs.length ||
    matrix.some(
      (row) =>
        row.length !== matrix.length ||
        !row.every(Number.isFinite),
    ) ||
    !rhs.every(Number.isFinite)
  ) {
    return "NUMERICALLY_UNRESOLVED";
  }

  const augmented = matrix.map(
    (row, index) => [...row, rhs[index]!],
  );

  const coefficientRank = estimateNumericalRank(matrix);
  const augmentedRank = estimateNumericalRank(augmented);

  if (coefficientRank.ambiguous || augmentedRank.ambiguous) {
    return "NUMERICALLY_UNRESOLVED";
  }

  if (augmentedRank.rank > coefficientRank.rank) {
    return "INCONSISTENT_SYSTEM";
  }

  if (augmentedRank.rank < coefficientRank.rank) {
    return "NUMERICALLY_UNRESOLVED";
  }

  if (coefficientRank.rank < matrix.length) {
    return "UNDERDETERMINED_SYSTEM";
  }

  if (coefficientRank.rank === matrix.length) {
    return "UNIQUE";
  }

  return "NUMERICALLY_UNRESOLVED";
}

export function solveLinearDcCircuit(
  circuit: CircuitDefinition,
): LinearDcSolverResult {
  const validation = validateCircuit(circuit);

  if (!validation.valid) {
    return {
      success: false,
      errors: validation.errors.map((issue) => ({
        code: "INVALID_CIRCUIT" as const,
        message: issue.message,
        path: issue.path,
      })),
    };
  }

  const referenceNodes = circuit.nodes.filter(
    (node) => node.isReference === true,
  );

  if (referenceNodes.length !== 1) {
    return failure(
      "REFERENCE_NODE_COUNT",
      `Exactly one reference node is required; found ${referenceNodes.length}.`,
    );
  }

  const referenceNodeId = referenceNodes[0]!.id;
  const nodeIds = circuit.nodes
    .filter((node) => node.id !== referenceNodeId)
    .map((node) => node.id);

  const nodeIndexes = new Map(
    nodeIds.map((nodeId, index) => [nodeId, index]),
  );

  const resistors: ResistorModel[] = [];
  const capacitors: CapacitorModel[] = [];
  const currentSources: CurrentSourceModel[] = [];
  const voltageSources: VoltageSourceModel[] = [];

  for (let index = 0; index < circuit.components.length; index += 1) {
    const component = circuit.components[index]!;
    const path = `components.${index}`;

    if (
      component.kind !== "resistor" &&
      component.kind !== "capacitor" &&
      component.kind !== "voltage-source" &&
      component.kind !== "current-source"
    ) {
      return failure(
        "UNSUPPORTED_COMPONENT",
        `Component "${component.id}" of kind "${component.kind}" is not supported by the linear DC solver.`,
        `${path}.kind`,
      );
    }

    const terminalNames = Object.keys(component.terminals).sort();

    if (
      terminalNames.length !== 2 ||
      terminalNames[0] !== "negative" ||
      terminalNames[1] !== "positive"
    ) {
      return failure(
        "INVALID_COMPONENT_TERMINALS",
        `Component "${component.id}" must define exactly positive and negative terminals.`,
        `${path}.terminals`,
      );
    }

    const positive = component.terminals.positive;
    const negative = component.terminals.negative;

    if (positive === undefined || negative === undefined) {
      return failure(
        "INVALID_COMPONENT_PARAMETER",
        `Component "${component.id}" must define positive and negative terminals.`,
        `${path}.terminals`,
      );
    }

    if (component.kind === "resistor") {
      const resistance = numericParameter(
        circuit,
        component.id,
        "resistanceOhms",
      );

      if (resistance === undefined || resistance <= 0) {
        return failure(
          "INVALID_COMPONENT_PARAMETER",
          `Resistor "${component.id}" requires a finite positive resistanceOhms value.`,
          `${path}.parameters.resistanceOhms`,
        );
      }

      resistors.push({
        id: component.id,
        positive,
        negative,
        resistance,
      });
    } else if (component.kind === "capacitor") {
      // An ideal capacitor is an open circuit at steady-state DC.
      // Capacitance and initial charge are outside this solver's model.
      capacitors.push({
        id: component.id,
        positive,
        negative,
      });
    } else if (component.kind === "current-source") {
      const current = numericParameter(
        circuit,
        component.id,
        "currentAmps",
      );

      if (current === undefined) {
        return failure(
          "INVALID_COMPONENT_PARAMETER",
          `Current source "${component.id}" requires a finite currentAmps value.`,
          `${path}.parameters.currentAmps`,
        );
      }

      currentSources.push({ id: component.id, positive, negative, current });
    } else {
      const voltage = numericParameter(
        circuit,
        component.id,
        "voltageVolts",
      );

      if (voltage === undefined) {
        return failure(
          "INVALID_COMPONENT_PARAMETER",
          `Voltage source "${component.id}" requires a finite voltageVolts value.`,
          `${path}.parameters.voltageVolts`,
        );
      }

      voltageSources.push({ id: component.id, positive, negative, voltage });
    }
  }

  const nodeCount = nodeIds.length;
  const matrixSize = nodeCount + voltageSources.length;

  if (matrixSize === 0) {
    return failure(
      "SINGULAR_SYSTEM",
      "The circuit contains no unknowns to solve.",
    );
  }

  const matrix = Array.from(
    { length: matrixSize },
    () => Array<number>(matrixSize).fill(0),
  );
  const rhs = Array<number>(matrixSize).fill(0);

  const addConductance = (
    positive: string,
    negative: string,
    conductance: number,
  ): boolean => {
    const p = nodeIndexes.get(positive);
    const n = nodeIndexes.get(negative);

    if (p !== undefined) matrix[p]![p]! += conductance;
    if (n !== undefined) matrix[n]![n]! += conductance;
    if (p !== undefined && n !== undefined) {
      matrix[p]![n]! -= conductance;
      matrix[n]![p]! -= conductance;
    }

    return matrix.every((row) => row.every(Number.isFinite));
  };

  for (const resistor of resistors) {
    const conductance = 1 / resistor.resistance;

    if (
      !Number.isFinite(conductance) ||
      conductance <= 0
    ) {
      return failure(
        "INVALID_COMPONENT_PARAMETER",
        `Resistor "${resistor.id}" produces an unrepresentable conductance.`,
        `components.${resistor.id}.parameters.resistanceOhms`,
      );
    }

    if (!addConductance(
      resistor.positive,
      resistor.negative,
      conductance,
    )) {
      return failure(
        "NUMERICAL_FAILURE",
        `Resistor "${resistor.id}" caused non-finite MNA matrix accumulation.`,
        `components.${resistor.id}.parameters.resistanceOhms`,
      );
    }
  }

  for (const source of currentSources) {
    const p = nodeIndexes.get(source.positive);
    const n = nodeIndexes.get(source.negative);

    // Positive current flows from the positive terminal to the negative.
    if (p !== undefined) rhs[p]! -= source.current;
    if (n !== undefined) rhs[n]! += source.current;

    if (!rhs.every(Number.isFinite)) {
      return failure(
        "NUMERICAL_FAILURE",
        `Current source "${source.id}" caused non-finite MNA RHS accumulation.`,
        `components.${source.id}.parameters.currentAmps`,
      );
    }
  }

  for (let index = 0; index < voltageSources.length; index += 1) {
    const source = voltageSources[index]!;
    const sourceRow = nodeCount + index;
    const p = nodeIndexes.get(source.positive);
    const n = nodeIndexes.get(source.negative);

    if (p !== undefined) {
      matrix[p]![sourceRow]! += 1;
      matrix[sourceRow]![p]! += 1;
    }

    if (n !== undefined) {
      matrix[n]![sourceRow]! -= 1;
      matrix[sourceRow]![n]! -= 1;
    }

    rhs[sourceRow] = source.voltage;

    if (
      !matrix.every((row) => row.every(Number.isFinite)) ||
      !rhs.every(Number.isFinite)
    ) {
      return failure(
        "NUMERICAL_FAILURE",
        `Voltage source "${source.id}" caused non-finite MNA assembly.`,
        `components.${source.id}`,
      );
    }
  }

  const solution = solveLinearSystem(matrix, rhs);

  if (solution === undefined) {
    const classification = classifyLinearSystem(matrix, rhs);

    if (classification === "INCONSISTENT_SYSTEM") {
      return failure(
        "INCONSISTENT_SYSTEM",
        "The circuit equations are inconsistent. Check ideal source constraints and circuit connectivity.",
      );
    }

    if (classification === "UNDERDETERMINED_SYSTEM") {
      return failure(
        "UNDERDETERMINED_SYSTEM",
        "The circuit equations do not determine a unique solution. Check for floating nodes or redundant ideal sources.",
      );
    }

    return failure(
      "NUMERICALLY_UNRESOLVED",
      classification === "NUMERICALLY_UNRESOLVED"
        ? "The numerical rank of the circuit equations could not be classified reliably."
        : "The system appears full rank, but the current solver could not produce a solution reliably.",
    );
  }

  if (!hasAcceptableResidual(matrix, rhs, solution)) {
    return failure(
      "NUMERICAL_FAILURE",
      "The computed solution does not satisfy the original MNA equations within the residual tolerance.",
    );
  }

  const voltageAt = (nodeId: string): number =>
    nodeId === referenceNodeId
      ? 0
      : solution[nodeIndexes.get(nodeId)!]!;

  const nodeVoltages: Record<string, number> = {};
  setOwnProperty(nodeVoltages, referenceNodeId, 0);

  for (const nodeId of nodeIds) {
    const voltage = voltageAt(nodeId);

    if (!Number.isFinite(voltage)) {
      return failure(
        "NON_FINITE_RESULT",
        `The calculated voltage at node "${nodeId}" is not finite.`,
        `nodes.${nodeId}`,
      );
    }

    setOwnProperty(nodeVoltages, nodeId, voltage);
  }

  const branchResults: Record<string, CircuitBranchResult> = {};

  const addBranchResult = (
    id: string,
    result: CircuitBranchResult,
  ): LinearDcSolverResult | undefined => {
    const values = [
      ["voltageVolts", result.voltageVolts],
      ["currentAmps", result.currentAmps],
      ["powerWatts", result.powerWatts],
    ] as const;

    for (const [parameter, value] of values) {
      if (!Number.isFinite(value)) {
        return failure(
          "NON_FINITE_RESULT",
          `The calculated ${parameter} for branch "${id}" is not finite.`,
          `components.${id}.${parameter}`,
        );
      }
    }

    setOwnProperty(branchResults, id, result);
    return undefined;
  };

  for (const resistor of resistors) {
    const voltageVolts =
      voltageAt(resistor.positive) - voltageAt(resistor.negative);
    const currentAmps = voltageVolts / resistor.resistance;

    const error = addBranchResult(resistor.id, {
      voltageVolts,
      currentAmps,
      powerWatts: voltageVolts * currentAmps,
    });

    if (error !== undefined) return error;
  }

  for (const source of currentSources) {
    const voltageVolts =
      voltageAt(source.positive) - voltageAt(source.negative);

    const error = addBranchResult(source.id, {
      voltageVolts,
      currentAmps: source.current,
      powerWatts: voltageVolts * source.current,
    });

    if (error !== undefined) return error;
  }

  for (let index = 0; index < voltageSources.length; index += 1) {
    const source = voltageSources[index]!;
    const voltageVolts =
      voltageAt(source.positive) - voltageAt(source.negative);

    const currentAmps = solution[nodeCount + index]!;

    const error = addBranchResult(source.id, {
      voltageVolts,
      currentAmps,
      powerWatts: voltageVolts * currentAmps,
    });

    if (error !== undefined) return error;
  }

  for (const capacitor of capacitors) {
    const positiveIndex = nodeIndexes.get(capacitor.positive);
    const negativeIndex = nodeIndexes.get(capacitor.negative);

    const positiveVoltage =
      positiveIndex === undefined ? 0 : solution[positiveIndex]!;
    const negativeVoltage =
      negativeIndex === undefined ? 0 : solution[negativeIndex]!;

    const voltageVolts = positiveVoltage - negativeVoltage;

    if (!Number.isFinite(voltageVolts)) {
      return failure(
        "NON_FINITE_RESULT",
        `Capacitor "${capacitor.id}" produced a non-finite branch voltage.`,
        `components.${capacitor.id}`,
      );
    }

    setOwnProperty(branchResults, capacitor.id, {
      voltageVolts,
      currentAmps: 0,
      powerWatts: 0,
    });
  }

  return {
    success: true,
    errors: [],
    analysis: {
      referenceNodeId,
      nodeVoltages,
      branchResults,
    },
  };
}
