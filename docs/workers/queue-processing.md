# Queue Processing

## Queues

| Queue | Producer | Consumer |
|-------|----------|----------|
| `hotel-ingestion` | API | content-worker |
| `hotel-mapping` | content-worker | mapping-worker |
| `hotel-enrichment` | mapping-worker | enrichment-worker |
| `hotel-media-processing` | API / enrichment | media-worker |
| `hotel-search-index` | enrichment-worker | search-indexer |
| `hotel-reprocessing` | API | content-worker |

## Idempotency

- Raw payload checksum prevents duplicate versions
- Mapping upsert on `supplierHotelId` unique constraint
- Photo content hash deduplication

## Retry

BullMQ default retries + `withExponentialBackoff` for external API calls.
