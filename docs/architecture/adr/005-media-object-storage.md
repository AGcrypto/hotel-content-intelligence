# ADR 005: Media in Object Storage

## Status

Accepted

## Decision

PostgreSQL stores photo metadata only. Blobs in S3-compatible storage with CDN URLs.

## Rationale

Tens of millions of photos cannot live in PG. Enables resize/WebP pipeline async processing.
