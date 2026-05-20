# Enrichment Pipeline

Location: `libs/enrichment`

## Principles

1. **Never overwrite verified data** with AI content
2. **source_priority** + **source_reliability_score** resolve conflicts
3. Rate limiting via `ENRICHMENT_RATE_LIMIT_PER_MINUTE`

## Sources (Pluggable)

| Provider | Priority | Use |
|----------|----------|-----|
| OFFICIAL_WEBSITE | 1 | Descriptions, photos |
| GOOGLE_PLACES | 2 | Geo, POI |
| HOTELBEDS / EXPEDIA | 3–5 | Amenities, rooms |
| SLETAT | 10 | Ingestion only |
| AI_GENERATED | 99 | Summaries only, `isAiGenerated=true` |

## Resort Intelligence

- `ResortBeachInfo` — beach type, surface, sea entrance, reef/lagoon
- `ResortInfrastructure` — waterpark, villas, AI details
- `ResortGeoEnrichment` — distance to sea/airport, resort zone

## AI Content

Languages: EN, RU, UZ, TJ — stored in `hotel_descriptions` with `descriptionType=ai_summary`.

All AI output includes disclaimer and `dataConfidence=AI_GENERATED`.
