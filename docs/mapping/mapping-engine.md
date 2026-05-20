# Mapping Engine

Location: `libs/matching`

## Stages

| Level | Service | Signals |
|-------|---------|-----------|
| 1 | `DeterministicMatcherService` | Exact normalized name, country, city, geo radius |
| 2 | `FuzzyMatcherService` | Levenshtein, Jaro-Winkler, token Jaccard, cosine n-grams |
| 3 | Review queue | Confidence 70–89 |
| 4 | `SemanticMatcherService` | Embeddings (pluggable; token proxy in dev) |
| 5 | Photo (future) | Visual similarity |

## Thresholds (env)

| Variable | Default | Action |
|----------|---------|--------|
| `MAPPING_AUTO_THRESHOLD` | 90 | Auto-map |
| `MAPPING_REVIEW_THRESHOLD` | 70 | Manual review |
| `MAPPING_REJECT_THRESHOLD` | 40 | Reject / create new |

## Scoring Breakdown

Stored as JSON in `hotel_supplier_mappings.scoring_breakdown` for audit and ML training.

```json
{
  "nameExact": 100,
  "geoDistance": 95,
  "countryMatch": 100,
  "total": 98,
  "level": "DETERMINISTIC"
}
```

## Canonical Merge

Admin API `POST /api/v1/mapping/reviews/merge` consolidates duplicate masters.
