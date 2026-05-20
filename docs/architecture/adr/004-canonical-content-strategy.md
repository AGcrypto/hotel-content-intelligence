# ADR 004: Canonical Content Strategy

## Status

Accepted

## Decision

Field-level attribution via `canonical_field_attributions` and `hotel_content_sources`.

Resolution order:

1. Non-AI over AI
2. Lower `source_priority` number wins
3. Higher `source_reliability_score` wins

## Consequences

Every canonical field is traceable for OTA compliance and advisor trust.
