# Microservices

## Deployable Units

| App | Type | Port | Queues Consumed |
|-----|------|------|-----------------|
| hotel-content-api | HTTP | 3000 | produces |
| hotel-content-worker | Worker | — | `hotel-ingestion` |
| hotel-mapping-worker | Worker | — | `hotel-mapping` |
| hotel-enrichment-worker | Worker | — | `hotel-enrichment` |
| hotel-media-worker | Worker | — | `hotel-media-processing` |
| hotel-search-indexer | Worker | — | `hotel-search-index` |

## Shared Libraries (Not Deployed)

All business logic lives in `libs/*` — workers are thin BullMQ processors.

## Scaling

- Horizontal scale per worker type
- PostgreSQL read replicas for search-heavy API
- OpenSearch cluster for millions of documents
- Object storage CDN for media
