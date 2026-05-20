# Docker Setup

## Infrastructure Only

```bash
docker compose up -d postgres redis opensearch minio
```

## Full Stack

```bash
docker compose --profile app --profile workers up -d --build
```

## Images

- `docker/Dockerfile.api` — hotel-content-api
- `docker/Dockerfile.worker` — parameterized worker builds

## Volumes

- `postgres_data`, `redis_data`, `opensearch_data`, `minio_data`
