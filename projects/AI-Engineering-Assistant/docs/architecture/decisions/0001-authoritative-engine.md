# ADR 0001: TypeScript engineering engines remain authoritative

- Status: Accepted
- Date: 2026-11-22

## Context

Ogwusearch already contains deterministic engineering packages. Maintaining equivalent formulas
in a second language risks divergent results, units and validation behavior.

## Decision

Python agents may interpret, plan, coordinate and explain. Deterministic calculation and
engineering validation must be delegated to verified Ogwusearch engines. Python stores and
presents their returned evidence without claiming ownership of the calculation.

## Consequences

A real adapter depends on verified API/MCP contracts. Until then, production execution fails
closed. New calculations are not added to Python domain logic.
