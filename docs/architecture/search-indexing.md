# Search Indexing

Location: `libs/search`

## Index Document

Fields: `canonicalName`, `aliases`, `location` (geo_point), resort flags (`isBeachfront`, `hasWaterpark`, …), `qualityScore`, multilingual `descriptions`.

## Filters

API: `GET /api/v1/search/hotels?beachfront=true&ultraAllInclusive=true`

Supported: beachfront, private beach, adults only, ultra AI, waterpark, overwater villas, geo radius.

## Semantic Search (Future)

Index prepared for dense vector field when embedding service is connected.
