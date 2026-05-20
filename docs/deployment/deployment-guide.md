# Deployment Guide

## Prerequisites

- Node.js 20+
- Docker Compose for infra
- PostgreSQL 16 + PostGIS 3.4

## Steps

1. `docker compose up -d postgres redis opensearch minio`
2. `cp .env.example .env` — configure secrets
3. `npm ci && npx prisma migrate deploy`
4. Start services:
   - `npm run start:api:dev`
   - `npm run start:content-worker`
   - `npm run start:mapping-worker`
   - `npm run start:enrichment-worker`
   - `npm run start:media-worker`
   - `npm run start:search-indexer`

## Production

```bash
docker compose --profile app --profile workers up -d
```

See [docker-setup.md](./docker-setup.md) and [environment-variables.md](./environment-variables.md).
