# Ingestion Flow

```mermaid
sequenceDiagram
    participant API
    participant Q as BullMQ
    participant W as content-worker
    participant DB as PostgreSQL

    API->>Q: INGEST_PROVIDER_BATCH
    Q->>W: process
    W->>DB: store raw payload (immutable)
    W->>W: eligibility + normalize
    W->>DB: upsert supplier_hotel
    W->>Q: MATCH_SUPPLIER_HOTEL
```

## Incremental Sync

- Never full refresh
- Checkpoints in `provider_sync_checkpoints`
- Skip unchanged payloads (checksum match)
