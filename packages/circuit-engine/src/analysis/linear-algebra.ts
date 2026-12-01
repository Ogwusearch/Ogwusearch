/**
 * Independent dense linear algebra primitives.
 *
 * Scope:
 * - Square finite matrix validation.
 * - Infinity norm.
 * - Row and column equilibration.
 * - LU factorization with partial pivoting.
 * - Reusable solves for one or multiple right-hand sides.
 * - Explicit inverse-infinity-norm condition calculation.
 *
 * This module is deliberately independent of circuit assembly and
 * solver acceptance policy.
 *
 * No arbitrary near-zero pivot tolerance is applied here. Exact zero
 * pivots are rejected; numerical reliability must be assessed by
 * higher-level diagnostics.
 */

export interface MatrixEquilibration {
  readonly matrix: number[][];
  readonly rowScales: number[];
  readonly columnScales: number[];
}

export interface LuFactorization {
  readonly size: number;
  readonly lu: number[][];
  /**
   * permutation[i] identifies the original row now occupying row i.
   */
  readonly permutation: number[];
}

export interface MatrixCondition {
  readonly matrixInfinityNorm: number;
  readonly inverseInfinityNorm: number;
  readonly conditionInfinity: number;
}

function isFiniteSquareMatrix(
  matrix: readonly (readonly number[])[],
): boolean {
  const size = matrix.length;

  return size > 0 && matrix.every(
    (row) =>
      row.length === size &&
      row.every(Number.isFinite),
  );
}

/**
 * Computes the induced infinity norm:
 * maximum absolute row sum.
 *
 * Returns undefined for invalid matrices or overflow.
 */
export function matrixInfinityNorm(
  matrix: readonly (readonly number[])[],
): number | undefined {
  if (!isFiniteSquareMatrix(matrix)) return undefined;

  let norm = 0;

  for (const row of matrix) {
    let rowSum = 0;

    for (const value of row) {
      rowSum += Math.abs(value);

      if (!Number.isFinite(rowSum)) return undefined;
    }

    norm = Math.max(norm, rowSum);
  }

  return norm;
}

/**
 * Equilibrates a square matrix using reciprocal maximum magnitudes.
 *
 * First, each row is scaled so its largest absolute entry is 1.
 * Then, each column of the row-scaled matrix is scaled so its largest
 * absolute entry is 1.
 *
 * The returned convention is:
 *
 *     equilibrated = Dr * matrix * Dc
 *
 * where Dr and Dc are represented by rowScales and columnScales.
 *
 * The caller must apply rowScales to the right-hand side and
 * columnScales to the solution when transforming systems.
 */
export function equilibrateMatrix(
  input: readonly (readonly number[])[],
): MatrixEquilibration | undefined {
  if (!isFiniteSquareMatrix(input)) return undefined;

  const size = input.length;
  const rowScales: number[] = [];
  const rowScaled = input.map((row) => [...row]);

  for (let rowIndex = 0; rowIndex < size; rowIndex += 1) {
    let maximum = 0;

    for (const value of rowScaled[rowIndex]!) {
      maximum = Math.max(maximum, Math.abs(value));
    }

    if (maximum === 0) return undefined;

    const scale = 1 / maximum;
    if (!Number.isFinite(scale) || scale === 0) return undefined;

    rowScales.push(scale);

    for (let column = 0; column < size; column += 1) {
      rowScaled[rowIndex]![column] = rowScaled[rowIndex]![column]! * scale;
    }
  }

  const columnScales: number[] = [];

  for (let column = 0; column < size; column += 1) {
    let maximum = 0;

    for (let row = 0; row < size; row += 1) {
      maximum = Math.max(
        maximum,
        Math.abs(rowScaled[row]![column]!),
      );
    }

    if (maximum === 0) return undefined;

    const scale = 1 / maximum;
    if (!Number.isFinite(scale) || scale === 0) return undefined;

    columnScales.push(scale);

    for (let row = 0; row < size; row += 1) {
      rowScaled[row]![column] = rowScaled[row]![column]! * scale;
    }
  }

  if (!rowScaled.every((row) => row.every(Number.isFinite))) {
    return undefined;
  }

  return {
    matrix: rowScaled,
    rowScales,
    columnScales,
  };
}

/**
 * Applies the row scaling from an equilibration to a right-hand side.
 */
export function scaleRightHandSide(
  rhs: readonly number[],
  rowScales: readonly number[],
): number[] | undefined {
  if (
    rhs.length === 0 ||
    rhs.length !== rowScales.length ||
    !rhs.every(Number.isFinite) ||
    !rowScales.every(
      (scale) => Number.isFinite(scale) && scale > 0,
    )
  ) {
    return undefined;
  }

  const scaled = rhs.map(
    (value, index) => value * rowScales[index]!,
  );

  return scaled.every(Number.isFinite) ? scaled : undefined;
}

/**
 * Factorizes a finite square matrix using LU decomposition
 * with partial row pivoting.
 *
 * Returns undefined for invalid or exactly singular matrices.
 * Near-singular matrices may still factorize; callers must perform
 * separate conditioning and accuracy assessments.
 */
export function factorizeLu(
  input: readonly (readonly number[])[],
): LuFactorization | undefined {
  if (!isFiniteSquareMatrix(input)) return undefined;

  const size = input.length;
  const lu = input.map((row) => [...row]);
  const permutation = Array.from(
    { length: size },
    (_, index) => index,
  );

  for (let column = 0; column < size; column += 1) {
    let pivotRow = column;

    for (let row = column + 1; row < size; row += 1) {
      if (
        Math.abs(lu[row]![column]!) >
        Math.abs(lu[pivotRow]![column]!)
      ) {
        pivotRow = row;
      }
    }

    const pivotCandidate = lu[pivotRow]![column]!;

    if (
      !Number.isFinite(pivotCandidate) ||
      pivotCandidate === 0
    ) {
      return undefined;
    }

    if (pivotRow !== column) {
      [lu[column], lu[pivotRow]] = [
        lu[pivotRow]!,
        lu[column]!,
      ];

      [permutation[column], permutation[pivotRow]] = [
        permutation[pivotRow]!,
        permutation[column]!,
      ];
    }

    const pivot = lu[column]![column]!;

    for (let row = column + 1; row < size; row += 1) {
      const multiplier = lu[row]![column]! / pivot;

      if (!Number.isFinite(multiplier)) return undefined;

      lu[row]![column] = multiplier;

      for (
        let entry = column + 1;
        entry < size;
        entry += 1
      ) {
        lu[row]![entry] =
          lu[row]![entry]! - multiplier * lu[column]![entry]!;

        if (!Number.isFinite(lu[row]![entry]!)) {
          return undefined;
        }
      }
    }
  }

  return { size, lu, permutation };
}

/**
 * Solves LU*x = P*b using a previously computed factorization.
 *
 * The factorization is not modified.
 */
export function solveFactoredSystem(
  factorization: LuFactorization,
  rhs: readonly number[],
): number[] | undefined {
  const { size, lu, permutation } = factorization;

  if (
    size === 0 ||
    lu.length !== size ||
    permutation.length !== size ||
    rhs.length !== size ||
    !rhs.every(Number.isFinite)
  ) {
    return undefined;
  }

  const solution = permutation.map(
    (originalRow) => rhs[originalRow]!,
  );

  if (!solution.every(Number.isFinite)) return undefined;

  // Forward substitution: L*y = P*b.
  for (let row = 0; row < size; row += 1) {
    let value = solution[row]!;

    for (let column = 0; column < row; column += 1) {
      value -= lu[row]![column]! * solution[column]!;
    }

    if (!Number.isFinite(value)) return undefined;
    solution[row] = value;
  }

  // Back substitution: U*x = y.
  for (let row = size - 1; row >= 0; row -= 1) {
    let value = solution[row]!;

    for (let column = row + 1; column < size; column += 1) {
      value -= lu[row]![column]! * solution[column]!;
    }

    const pivot = lu[row]![row]!;

    if (pivot === 0 || !Number.isFinite(pivot)) {
      return undefined;
    }

    value /= pivot;

    if (!Number.isFinite(value)) return undefined;
    solution[row] = value;
  }

  return solution;
}

/**
 * Solves a system with multiple right-hand sides.
 *
 * rhsMatrix is represented as rows of right-hand-side columns.
 * For n equations and k right-hand sides, its shape is n-by-k.
 * The returned solution has the same shape.
 */
export function solveFactoredSystems(
  factorization: LuFactorization,
  rhsMatrix: readonly (readonly number[])[],
): number[][] | undefined {
  const size = factorization.size;

  if (
    size === 0 ||
    rhsMatrix.length !== size ||
    rhsMatrix[0]!.length === 0 ||
    !rhsMatrix.every(
      (row) =>
        row.length === rhsMatrix[0]!.length &&
        row.every(Number.isFinite),
    )
  ) {
    return undefined;
  }

  const columnCount = rhsMatrix[0]!.length;
  const result = Array.from(
    { length: size },
    () => Array<number>(columnCount).fill(0),
  );

  for (let column = 0; column < columnCount; column += 1) {
    const rhs = rhsMatrix.map((row) => row[column]!);
    const solution = solveFactoredSystem(factorization, rhs);

    if (solution === undefined) return undefined;

    for (let row = 0; row < size; row += 1) {
      result[row]![column] = solution[row]!;
    }
  }

  return result;
}

/**
 * Computes the infinity-norm condition number:
 *
 *     ||A||_infinity * ||inverse(A)||_infinity
 *
 * The inverse norm is calculated explicitly by solving against
 * each coordinate basis vector. This is intended for small dense
 * matrices and independent verification, not large sparse systems.
 *
 * Returns undefined if factorization, solves, or norm calculations
 * are invalid or non-finite.
 */
export function estimateConditionInfinity(
  matrix: readonly (readonly number[])[],
): MatrixCondition | undefined {
  const matrixNorm = matrixInfinityNorm(matrix);
  const factorization = factorizeLu(matrix);

  if (
    matrixNorm === undefined ||
    matrixNorm === 0 ||
    factorization === undefined
  ) {
    return undefined;
  }

  const size = matrix.length;
  const inverseRowSums = Array<number>(size).fill(0);

  for (let column = 0; column < size; column += 1) {
    const basis = Array<number>(size).fill(0);
    basis[column] = 1;

    const inverseColumn = solveFactoredSystem(
      factorization,
      basis,
    );

    if (inverseColumn === undefined) return undefined;

    for (let row = 0; row < size; row += 1) {
      inverseRowSums[row] =
        inverseRowSums[row]! + Math.abs(inverseColumn[row]!);

      if (!Number.isFinite(inverseRowSums[row])) {
        return undefined;
      }
    }
  }

  const inverseNorm = Math.max(...inverseRowSums);
  const condition = matrixNorm * inverseNorm;

  if (
    !Number.isFinite(inverseNorm) ||
    !Number.isFinite(condition)
  ) {
    return undefined;
  }

  return {
    matrixInfinityNorm: matrixNorm,
    inverseInfinityNorm: inverseNorm,
    conditionInfinity: condition,
  };
}
