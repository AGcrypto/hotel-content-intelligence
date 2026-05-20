# ADR 003: Matching Pipeline Order

## Status

Accepted

## Decision

Strict order: normalization → deterministic → fuzzy → manual review → semantic AI.

Semantic matching never runs before fuzzy evaluation. Photo matching reserved for future Level 4.

## Rationale

Cost control for embedding APIs; deterministic matches avoid false semantic merges.
