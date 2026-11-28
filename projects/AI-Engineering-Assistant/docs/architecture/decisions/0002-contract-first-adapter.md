# ADR 0002: Contract-first integration adapter

- Status: Accepted
- Date: 2026-11-22

## Context

The inspection output shows API and MCP service packages but does not show their public routes or
tool schemas.

## Decision

Define an application Protocol and transport-neutral envelope first. Implement a transport adapter
only after actual service contracts, authentication and supported operations are inspected.

## Consequences

Phase 0 can be tested without a running TypeScript service. The opaque envelope is a temporary
integration boundary, not a replacement for the eventual versioned wire schema.
