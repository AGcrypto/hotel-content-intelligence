# API Contracts

Base URL: `http://localhost:3000`

Swagger: `/api/docs`

## Pipeline (synchronous — dev/bootstrap)

### GET /api/v1/pipeline/status

Returns `mockMode`, registered `providers`.

### POST /api/v1/pipeline/run

Runs ingest → map → enrich in one request. No workers required.

```json
{ "provider": "SLETAT", "countryCodes": ["TR", "AE", "MV"] }
```

## Health

### GET /health/ready

Postgres, Redis, OpenSearch status + `masterHotels`, `supplierHotels`, `pendingReviews` counts.

## Ingestion

### POST /api/v1/ingestion/sync

```json
{
  "provider": "SLETAT",
  "countryCodes": ["TR", "AE"],
  "batchSize": 100
}
```

Response: `{ "jobId": "...", "status": "queued" }`

## Mapping Review

### GET /api/v1/mapping/reviews?status=pending

### POST /api/v1/mapping/reviews/:reviewId/approve

```json
{ "masterHotelId": "uuid", "reviewedBy": "admin@example.com" }
```

### POST /api/v1/mapping/reviews/merge

```json
{
  "targetMasterHotelId": "uuid",
  "sourceMasterHotelIds": ["uuid", "uuid"]
}
```

## Hotels

### GET /api/v1/hotels/:id

Returns master hotel with geo, descriptions, photos, beach, infrastructure, attributions.

## Search

### GET /api/v1/search/hotels?q=rixos&countryCode=TR&beachfront=true
