# Architecture

## System Context

```mermaid
flowchart TB
    subgraph Providers
        Sletat[Sletat API]
        Future[Expedia / Hotelbeds / ...]
    end

    subgraph Platform
        API[hotel-content-api]
        CW[hotel-content-worker]
        MW[hotel-mapping-worker]
        EW[hotel-enrichment-worker]
        MedW[hotel-media-worker]
        SI[hotel-search-indexer]
    end

    subgraph Data
        PG[(PostgreSQL + PostGIS)]
        Redis[(Redis / BullMQ)]
        OS[(OpenSearch)]
        S3[(Object Storage)]
    end

    Sletat --> CW
    Future -.-> CW
    API --> Redis
    CW --> PG
    CW --> Redis
    MW --> PG
    EW --> PG
    MedW --> S3
    SI --> OS
    API --> PG
    API --> OS
```

## Layered Design

1. **Provider Adapters** (`libs/providers`) — supplier-specific ingestion
2. **Ingestion** (`libs/ingestion`) — raw payload, normalization pipeline
3. **Normalization** (`libs/normalization`) — name/brand/eligibility
4. **Matching** (`libs/matching`) — deterministic → fuzzy → semantic
5. **Enrichment** (`libs/enrichment`) — canonical resolution, resort intelligence
6. **Media** (`libs/media`) — pHash, quality scoring, object storage
7. **Search** (`libs/search`) — OpenSearch indexing & queries
8. **Database** (`libs/database`) — repositories, Prisma

## Matching Order (Mandatory)

```mermaid
sequenceDiagram
    participant N as Normalization
    participant D as Deterministic
    participant F as Fuzzy
    participant R as Manual Review
    participant S as Semantic AI

    N->>D: normalized name + geo
    alt score >= 90
        D-->>API: AUTO_MAP
    else score 70-89
        D->>F: fuzzy candidates
        F-->>R: MANUAL_REVIEW
    else score < 70
        F->>S: semantic embeddings
        S-->>R: review or CREATE_NEW
    end
```

## Multi-Tenancy Preparation

`MasterHotel.tenantId` and mapping tables support future white-label catalogs without schema migration.

## Kafka Readiness

`DomainEventPublisherService` abstracts event emission — Redis now, Kafka when `KAFKA_ENABLED=true`.
