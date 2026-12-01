# @ogwusearch/circuit-engine

**Circuit topology, structural validation, and linear DC circuit analysis for the Ogwusearch Engineering platform.**

`@ogwusearch/circuit-engine` is a domain-specific engineering package for representing electrical circuits, validating circuit definitions, and solving supported linear DC circuits.

It belongs to the Ogwusearch Engineering ecosystem and builds on the shared engineering foundation while keeping circuit-specific contracts and analysis logic within the circuit domain.

## 1. Current Capabilities

The package provides:

- Circuit topology contracts and component definitions.
- Circuit node and terminal connectivity validation.
- Duplicate identifier and unsupported component detection.
- Linear DC operating-point analysis using modified nodal analysis (MNA).
- Matrix equilibration and LU factorization with partial pivoting.
- Reusable factorization and multiple-right-hand-side solving primitives.
- Numerical conditioning and backward-error diagnostics.
- Support for resistors and independent ideal DC voltage and current sources.
- Calculated node voltages and branch voltage, current, and power.
- Explicit errors for malformed circuits, invalid parameters, unsupported components, and unresolved linear systems.
- Public TypeScript exports for downstream applications and engineering packages.

**Verification status:** The LU-based solver integration has passed package typechecking. The near-singular numerical reliability regression and complete test suite must pass before the numerical implementation is considered verified.

## 2. Package Architecture

```text
@ogwusearch/circuit-engine
├── contracts/
│   └── circuit.ts
├── validation/
│   └── validate-circuit.ts
├── analysis/
│   ├── linear-dc-solver.ts
│   └── linear-algebra.ts
├── __tests__/
│   ├── circuit.test.ts
│   ├── linear-dc-solver.test.ts
│   ├── linear-dc-reliability.test.ts
│   ├── linear-dc-stress.test.ts
│   └── linear-algebra.test.ts
└── index.ts
```

### Architecture responsibilities

| Area | Responsibility |
|---|---|
| `contracts` | Defines circuit nodes, components, parameters, and circuit definitions. |
| `validation` | Checks circuit structure, identifiers, terminals, and connectivity. |
| `analysis/linear-dc-solver.ts` | Builds and solves the supported circuit MNA system and calculates branch results. |
| `analysis/linear-algebra.ts` | Provides matrix equilibration, LU factorization, triangular-system solving, and condition estimation. |
| `__tests__` | Verifies structural validation, numerical results, sign conventions, linear algebra, reliability, and stress cases. |
| `index.ts` | Defines the public package API. |

Circuit-specific behavior remains inside this package. Shared validation and engineering infrastructure should be reused rather than duplicated.

## 3. Circuit Contracts

### Circuit component kinds

The circuit contract currently recognizes these component kinds:

- `resistor`
- `capacitor`
- `inductor`
- `diode`
- `bjt`
- `mosfet`
- `op-amp`
- `transformer`
- `voltage-source`
- `current-source`
- `switch`

**Important:** Recognition by the circuit contract does not imply that a component is supported by the DC solver. The current solver supports only resistors and independent ideal DC sources.

### Core types

```typescript
export interface CircuitNode {
  readonly id: string;
  readonly name?: string;
  readonly isReference?: boolean;
}

export type CircuitParameterValue =
  | number
  | string
  | boolean;

export interface CircuitComponent {
  readonly id: string;
  readonly kind: CircuitComponentKind;
  readonly terminals: Readonly<Record<string, string>>;
  readonly parameters: Readonly<
    Record<string, CircuitParameterValue>
  >;
}

export interface CircuitDefinition {
  readonly id: string;
  readonly name?: string;
  readonly nodes: readonly CircuitNode[];
  readonly components: readonly CircuitComponent[];
}
```

These contracts provide a structured representation of a circuit without tying the circuit definition to a particular user interface, database, or simulation application.

## 4. Structural Validation

Use `validateCircuit()` to validate a circuit definition before performing analysis.

```typescript
import {
  validateCircuit,
} from "@ogwusearch/circuit-engine";

const result = validateCircuit(circuit);

if (!result.valid) {
  console.error(result.errors);
}
```

Structural validation checks include:

- Circuit and component identifiers.
- Duplicate identifiers.
- Recognized component kinds.
- Required component terminals.
- Valid node references.
- Connectivity constraints.

Structural validation and numerical analysis serve different purposes:

- **Structural validation** checks whether the circuit definition is well formed.
- **Numerical analysis** checks whether the supported electrical model can be formulated and solved.

A structurally valid circuit may still be unsupported by the linear DC solver or produce an inconsistent, underdetermined, or numerically unresolved system.

## 5. Linear DC Analysis

The public solver is:

```typescript
solveLinearDcCircuit(circuit)
```

It calculates the DC operating point of supported circuits using modified nodal analysis and the package's linear-algebra routines.

### Supported components

| Component | Parameter | Requirements |
|---|---|---|
| Resistor | `resistanceOhms` | Finite and greater than zero |
| Voltage source | `voltageVolts` | Finite numeric value |
| Current source | `currentAmps` | Finite numeric value |

The solver requires exactly one reference node.

### MNA formulation

For supported circuits, the solver constructs a modified nodal analysis system:

\[
\begin{bmatrix}
G & B\\
B^T & 0
\end{bmatrix}
\begin{bmatrix}
V\\
I_v
\end{bmatrix}
=
\begin{bmatrix}
J\\
E
\end{bmatrix}
\]

Where:

- \(G\) is the nodal conductance matrix.
- \(B\) represents independent voltage-source connections.
- \(V\) contains non-reference node voltages.
- \(I_v\) contains ideal voltage-source branch currents.
- \(J\) contains current-source contributions.
- \(E\) contains voltage-source values.

The reference node is excluded from the voltage unknowns.

### Example: 12 V resistor divider

```typescript
import {
  solveLinearDcCircuit,
} from "@ogwusearch/circuit-engine";

import type {
  CircuitDefinition,
} from "@ogwusearch/circuit-engine";

const circuit: CircuitDefinition = {
  id: "voltage-divider",
  name: "12 V Resistor Divider",

  nodes: [
    { id: "ground", isReference: true },
    { id: "input" },
    { id: "midpoint" },
  ],

  components: [
    {
      id: "v1",
      kind: "voltage-source",
      terminals: {
        positive: "input",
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
        positive: "input",
        negative: "midpoint",
      },
      parameters: {
        resistanceOhms: 1000,
      },
    },
    {
      id: "r2",
      kind: "resistor",
      terminals: {
        positive: "midpoint",
        negative: "ground",
      },
      parameters: {
        resistanceOhms: 1000,
      },
    },
  ],
};

const result = solveLinearDcCircuit(circuit);

if (!result.success) {
  console.error(result.errors);
} else {
  console.log(
    "Midpoint voltage:",
    result.analysis.nodeVoltages.midpoint,
    "V",
  );

  console.log(
    "R1 current:",
    result.analysis.branchResults.r1?.currentAmps,
    "A",
  );

  console.log(
    "R2 power:",
    result.analysis.branchResults.r2?.powerWatts,
    "W",
  );
}
```

Expected results, within normal floating-point numerical tolerance:

| Quantity | Expected value |
|---|---:|
| Input node voltage | 12 V |
| Midpoint voltage | 6 V |
| R1 current | 0.006 A |
| R2 current | 0.006 A |
| R1 power | 0.036 W |
| R2 power | 0.036 W |
| Ideal source power | -0.072 W |

The source power is negative because the source supplies power while the resistors absorb it.

## 6. Linear Algebra and Numerical Method

The linear DC solver uses a dedicated linear-algebra module rather than relying on an unqualified Gaussian-elimination implementation.

### Matrix equilibration

The solver applies row and column scaling to improve the numerical balance of the system.

The transformed system is:

\[
\hat{A}=D_r A D_c
\]

\[
\hat{b}=D_r b
\]

Where \(D_r\) and \(D_c\) are diagonal scaling matrices.

The transformed system is solved for the scaled unknowns, which are then converted back to the original variable scale.

Equilibration can improve numerical behavior when matrix rows or columns have substantially different magnitudes. It does not guarantee that an ill-conditioned system becomes reliable.

### LU factorization

The equilibrated matrix is factorized using LU decomposition with partial pivoting:

\[
P A = L U
\]

Where:

- \(P\) represents row permutations.
- \(L\) is the lower triangular factor.
- \(U\) is the upper triangular factor.

The factorization can be reused to solve multiple right-hand sides without repeating the decomposition.

### Numerical reliability checks

The numerical implementation includes:

- Matrix and right-hand-side dimension checks.
- Finite-value checks.
- Equilibration failure detection.
- Pivot checks during factorization.
- Numerical rank assessment for system classification.
- Condition-number estimation.
- Backward-error assessment.
- Numerical rejection when the reliability screening criterion is not satisfied.

A backward residual measures how closely a computed solution satisfies the equations. A small residual alone does not establish that the calculated solution is close to the mathematically exact solution.

Condition estimates and backward-error diagnostics provide useful numerical screening, but they are floating-point estimates rather than certified forward-error bounds.

Consequently, the solver must not claim reliable results for every ill-conditioned circuit simply because factorization succeeds.

## 7. Result Contract

A successful solver result contains an `analysis` object.

```typescript
interface CircuitBranchResult {
  readonly voltageVolts: number;
  readonly currentAmps: number;
  readonly powerWatts: number;
}

interface LinearDcAnalysis {
  readonly referenceNodeId: string;
  readonly nodeVoltages: Readonly<
    Record<string, number>
  >;
  readonly branchResults: Readonly<
    Record<string, CircuitBranchResult>
  >;
}
```

The public result is a discriminated union:

- When `success` is `true`, the result contains `analysis` and an empty `errors` array.
- When `success` is `false`, the result contains an `errors` array explaining why analysis failed.

Node voltages are keyed by node ID. Branch results are keyed by component ID.

## 8. Electrical Sign Conventions

### Voltage sources

The specified voltage follows:

\[
V_{positive}-V_{negative}=V_s
\]

A negative `voltageVolts` value reverses the effective source polarity.

### Current sources

Positive current flows from the component's `positive` terminal to its `negative` terminal.

### Branch voltage and current

Branch voltage is:

\[
V_{branch}=V_{positive}-V_{negative}
\]

Branch current follows the same positive-to-negative reference direction.

For a resistor:

\[
I_{branch}=\frac{V_{branch}}{R}
\]

### Power

Branch power is:

\[
P_{branch}=V_{branch}I_{branch}
\]

Under this passive sign convention:

- Positive power indicates absorbed power.
- Negative power indicates supplied power.

These conventions allow results to be checked against Kirchhoff's Current Law, Kirchhoff's Voltage Law, and conservation of power.

## 9. Error Handling

The solver distinguishes structural errors, unsupported models, and linear-system failures.

The numerical classification distinguishes:

| Classification | Meaning |
|---|---|
| `UNIQUE` | The numerical rank assessment indicates a unique solution. |
| `INCONSISTENT_SYSTEM` | The augmented system appears to have a higher rank than the coefficient matrix. |
| `UNDERDETERMINED_SYSTEM` | The system appears to have fewer independent equations than unknowns. |
| `NUMERICALLY_UNRESOLVED` | Numerical ambiguity or reliability screening prevents accepting a solution. |

The public error contract should expose the applicable diagnostic codes, including:

- `INVALID_CIRCUIT`
- `REFERENCE_NODE_COUNT`
- `UNSUPPORTED_COMPONENT`
- `INVALID_COMPONENT_PARAMETER`
- `INVALID_COMPONENT_TERMINALS`
- `INCONSISTENT_SYSTEM`
- `UNDERDETERMINED_SYSTEM`
- `NUMERICALLY_UNRESOLVED`

`SINGULAR_SYSTEM` may remain in the public error union for compatibility with existing callers.

Example:

```typescript
const result = solveLinearDcCircuit(circuit);

if (!result.success) {
  for (const error of result.errors) {
    console.error(error.code);
    console.error(error.message);

    if (error.path) {
      console.error("Location:", error.path);
    }
  }
}
```

Callers should use error codes for programmatic handling and messages for diagnostic information.

## 10. Current Limitations

The following features are not currently implemented by the linear DC solver:

- Nonlinear operating-point analysis for diodes and transistors.
- MOSFET, BJT, and operational amplifier models.
- Capacitor and inductor transient behavior.
- AC frequency-domain analysis.
- Transient simulation and time-domain integration.
- Switching simulation.
- Temperature-dependent electrical models.
- Parasitic component modeling.
- Automated component selection or circuit optimization.
- Physical design-rule and safety-compliance verification.
- Certified numerical error bounds for arbitrary circuit matrices.
- General guarantees for severely ill-conditioned or extreme-scale systems.

These are potential future capabilities, not current solver guarantees.

## 11. Engineering Foundation Integration

The package is designed to work with shared Ogwusearch Engineering infrastructure, including:

- `@ogwusearch/engineering-types`
- `@ogwusearch/engineering-units`
- `@ogwusearch/engineering-validation`
- `@ogwusearch/engineering-core`

Circuit topology, supported electrical models, and numerical analysis remain circuit-domain responsibilities.

The package should remain reusable by command-line tools, APIs, engineering applications, and other domain engines without requiring a particular frontend or persistence technology.

## 12. Development and Verification

Run commands from the monorepo root.

### Run circuit-engine tests

```bash
pnpm exec vitest run packages/circuit-engine/src/__tests__
```

### Typecheck

```bash
pnpm --filter @ogwusearch/circuit-engine typecheck
```

### Build

```bash
pnpm --filter @ogwusearch/circuit-engine build
```

### Check patch formatting

```bash
git diff --check
```

The test suite includes coverage for:

- Circuit structural validation.
- Supported DC operating points.
- Voltage-source polarity.
- Current-source direction and signed branch currents.
- Kirchhoff's laws and power balance.
- Invalid parameters and terminals.
- Unsupported components.
- Reference-node constraints.
- Inconsistent and underdetermined systems.
- Linear algebra primitives.
- Numerical reliability and stress cases.

A passing typecheck is not a substitute for passing numerical tests. The solver should not be marked fully verified until the complete test suite, including near-singular reliability regressions, passes.

## 13. Design Principles

Development of `@ogwusearch/circuit-engine` follows these principles:

1. **Explicit contracts:** Circuit structure and parameters must be represented clearly.
2. **Deterministic analysis:** Identical supported inputs should produce consistent results within floating-point limitations.
3. **Explicit failures:** Unsupported or unsolvable circuits should return errors rather than fabricated results.
4. **Traceable calculations:** Results should be understandable through documented equations, sign conventions, and numerical assumptions.
5. **Separation of concerns:** Circuit-domain logic should remain separate from applications and infrastructure.
6. **Incremental implementation:** New component models and analysis modes should be introduced only with appropriate tests.
7. **Verification before expansion:** Existing functionality should remain tested as the package evolves.

Engineering development follows:

**Plan → Design → Implement → Verify → Approve**

## License

MIT. See the repository's applicable license file and package publishing configuration.

## DC analysis: supported scope and limitations

### Analysis model

The circuit engine provides static, linear DC circuit analysis using
Modified Nodal Analysis (MNA). Circuit definitions describe nodes,
component terminal connections, and component parameters. Structural
validation is performed before analysis.

The analysis represents a DC operating point. It does not simulate
time-dependent behavior or frequency-dependent response.

### Supported scope

The implementation is intended for small, dense linear DC systems
constructed from the component kinds and parameter contracts implemented
by this package.

The solver's supported input model is defined by:

- `CircuitDefinition`, `CircuitNode`, and `CircuitComponent` contracts.
- The `CircuitComponentKind` type and its implemented component handlers.
- The structural and component validation performed before assembly.

A component kind must not be considered supported merely because it can
be represented as a string or inserted into a circuit definition. It must
also have implemented solver behavior and corresponding tests.

The numerical solution path includes:

- Modified Nodal Analysis matrix assembly.
- LU factorization with partial pivoting.
- Matrix equilibration for improved numerical scaling.
- Numerical rank and solvability diagnostics.
- Condition-number estimation using the matrix infinity norm.
- Backward/forward error screening and residual checks against the
  original system.

Condition-number estimation solves against coordinate basis vectors
to obtain the inverse infinity norm. This is intended for small dense
matrices and independent numerical screening, not large sparse systems.

### Numerical outcomes and interpretation

A successful result means the assembled linear system passed the
solver's numerical checks. It does not establish that a physical circuit
has been wired correctly, that component models match real devices, or
that the design is safe to manufacture or operate.

Ill-conditioned, singular, inconsistent, or numerically unresolved
systems must not be interpreted as reliable operating points. A failed
or unresolved numerical result is not a valid circuit solution.

Floating-point calculations are subject to finite precision. Matrix
equilibration and residual/error checks reduce numerical risk but do not
eliminate it. A finite condition estimate is diagnostic information,
not a guarantee of accuracy.

### Limitations

The current engine is not a general-purpose SPICE simulator. The
following capabilities are outside its declared scope unless and until
they are explicitly implemented, validated, and covered by tests:

- Nonlinear device models and nonlinear operating-point iteration.
- Semiconductor device behavior such as diode and transistor models.
- Transient or time-domain simulation.
- AC, frequency-domain, and small-signal analysis.
- Switching behavior and event-driven simulation.
- Thermal, electromagnetic, and electromechanical coupling.
- Distributed transmission-line models.
- Large-scale sparse-matrix solving and sparse numerical factorization.
- Automatic model extraction from schematics or PCB layouts.
- Physical design-rule, electrical-rule, or hardware safety certification.

The solver must not be used as evidence of hardware safety, regulatory
compliance, thermal adequacy, component derating, or manufacturing
readiness.

### Acceptance boundary

The existing automated tests exercise circuit validation, linear algebra,
DC solving, numerical reliability, and stress cases. Passing these tests
demonstrates conformance to the tested software behavior; it does not
prove correctness for every possible circuit or numerical condition.

Before extending the solver, new component models or analysis modes
must have explicit contracts, mathematical formulation, failure
semantics, and independent regression tests.

The implementation and test suite define the actual supported behavior.
This documentation does not claim support for unimplemented component
kinds or analysis modes.
