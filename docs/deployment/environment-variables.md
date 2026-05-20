# Environment Variables

See `.env.example` for full list.

## Required

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_HOST` | BullMQ Redis host |

## Matching

| Variable | Default |
|----------|---------|
| `MAPPING_AUTO_THRESHOLD` | 90 |
| `MAPPING_REVIEW_THRESHOLD` | 70 |
| `GEO_MATCH_RADIUS_METERS` | 500 |

## Storage

| Variable | Description |
|----------|-------------|
| `STORAGE_PROVIDER` | minio \| s3 \| r2 |
| `STORAGE_BUCKET` | Media bucket name |
| `STORAGE_CDN_BASE_URL` | CDN prefix for URLs |
