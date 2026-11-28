# ADR 0003: Unconfigured engine integration fails closed

- Status: Accepted
- Date: 2026-11-22

## Context

A fake calculation response could be mistaken for a real engineering result.

## Decision

The default adapter raises `IntegrationNotConfigured`. Only test fixtures may return synthetic
responses, and those are clearly test-scoped.

## Consequences

The Phase 0 diagnostic can report an incomplete integration honestly. Users cannot accidentally
obtain an invented engineering result from the default application container.
