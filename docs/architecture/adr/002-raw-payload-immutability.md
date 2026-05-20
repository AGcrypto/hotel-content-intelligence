# ADR 002: Immutable Raw Payload Storage

## Status

Accepted

## Context

Reprocessing, debugging, and supplier dispute resolution require original data.

## Decision

`supplier_raw_payloads` stores versioned JSON with SHA-256 checksum. New version only when checksum changes.

## Consequences

- Storage growth — archive policy needed at scale
- Full replay of normalization/mapping pipelines possible
