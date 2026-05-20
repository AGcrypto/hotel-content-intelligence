# Photo System

Location: `libs/media`

## Storage

- **PostgreSQL**: metadata only
- **Object storage**: S3 / R2 / MinIO via `ObjectStorageService`

## Pipeline

```mermaid
flowchart LR
    A[Fetch URL] --> B[pHash + SHA256]
    B --> C{Duplicate?}
    C -->|yes| D[Mark duplicate]
    C -->|no| E[Quality score]
    E --> F[Upload WebP]
    F --> G[Select primary]
```

## Deduplication

- **Content hash** — exact byte match
- **Perceptual hash** — Hamming distance ≤ 5

## Quality Scoring

Factors: resolution, landscape aspect ratio, bytes-per-pixel, format (WebP/JPEG preferred).

## Categories

`BEACH`, `POOL`, `AERIAL`, `OVERWATER_VILLA`, `WATERPARK`, etc. — supports resort search filters.
