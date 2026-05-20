# Hotel Content Intelligence Service

**Repository:** https://github.com/AGcrypto/hotel-content-intelligence

Enterprise-grade hotel content aggregation, enrichment, normalization, mapping and intelligence platform for premium 4–5 star resort inventory.

## Architecture

NestJS monorepo with strict module boundaries:

| Service | Responsibility |
|---------|----------------|
| `hotel-content-api` | REST API, admin review panel, search |
| `hotel-content-worker` | Provider ingestion, raw payload storage |
| `hotel-mapping-worker` | Normalization → geo → fuzzy → review → semantic matching |
| `hotel-enrichment-worker` | External enrichment, AI summaries, quality scoring |
| `hotel-media-worker` | Photo pipeline, pHash dedup, object storage |
| `hotel-search-indexer` | OpenSearch indexing |

## Quick Start (no API keys)

```bash
cp .env.example .env   # USE_MOCK_DATA=true by default
docker compose up -d postgres redis
npm install
npx prisma migrate deploy
npm run start:api:dev
```

No Sletat, Google, or Expedia keys needed — the platform loads **7 built-in premium resort hotels** (Turkey, UAE, Maldives, Bali) and mock enrichment (beach, infrastructure).

Optional: `opensearch` and `minio` in Docker for search indexing and real object storage.

### One-command bootstrap

```bash
npm run dev:bootstrap
npm run start:api:dev
```

### Run full pipeline (no workers needed)

```bash
# Via API
curl -X POST http://localhost:3000/api/v1/pipeline/run \
  -H 'Content-Type: application/json' \
  -d '{"countryCodes":["TR","AE","MV"]}'

# Via CLI
npm run pipeline:run -- TR AE MV
```

### Async ingestion (requires workers + Redis)

```bash
curl -X POST http://localhost:3000/api/v1/ingestion/sync \
  -H 'Content-Type: application/json' \
  -d '{"countryCodes":["TR","AE"]}'
```

### Health

- `GET /health` — liveness
- `GET /health/ready` — Postgres, Redis, OpenSearch + hotel counts
- `GET /api/v1/pipeline/status` — mock mode & providers

## Documentation

See [`/docs`](./docs/) for architecture, ADRs, pipelines, and runbooks.

## Tech Stack

- NestJS, Prisma, PostgreSQL + PostGIS, Redis, BullMQ, OpenSearch, MinIO/S3
