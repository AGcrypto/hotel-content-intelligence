# ADR 001: Monorepo with Strict Module Boundaries

## Status

Accepted

## Context

Hotel content intelligence requires normalization, matching, enrichment, and media as independent evolvable domains.

## Decision

NestJS monorepo:

- **Apps** — thin deployable workers and API
- **Libs** — all business logic with explicit dependency direction

```
providers → ingestion → matching
normalization ← matching
enrichment ← database
media ← database
```

No cross-imports from matching to ingestion.

## Consequences

- Clear ownership per lib
- Independent testing
- Multiple worker scale profiles
