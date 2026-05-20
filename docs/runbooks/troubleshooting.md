# Troubleshooting

## Ingestion stuck

1. Check Redis: `redis-cli ping`
2. Check worker logs for `hotel-content-worker`
3. Inspect `provider_sync_checkpoints.status`

## Mapping not creating masters

1. Verify `supplier_hotels.mapping_status = UNMAPPED`
2. Check eligibility — 4/5 star + priority country
3. Review `hotel_mapping_reviews` for pending items

## OpenSearch connection failed

1. `curl http://localhost:9200/_cluster/health`
2. Verify `OPENSEARCH_NODE` in `.env`

## Duplicate photos

Expected — check `is_duplicate=true` and `duplicate_of_id`.

## AI overwriting supplier data

Should never happen — verify `is_ai_generated=false` on canonical descriptions.
