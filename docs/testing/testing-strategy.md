# Testing Strategy

## Coverage Targets

| Area | Target |
|------|--------|
| Core business logic | 80% |
| Normalization & matching | 90% |

## Test Types

- **Unit** — `*.spec.ts` in libs (normalization, matching, geo, media)
- **Integration** — repositories with test DB (CI)
- **E2E** — API with Supertest (future)

## Critical Scenarios

- Duplicate hotel detection (Hilton variants)
- Multilingual normalization
- Fuzzy matching accuracy
- Geo-distance matching
- Invalid/corrupted payloads
- Duplicate photo pHash
- Missing coordinates
- Conflicting mappings
- Queue retry behavior

## CI

`.github/workflows/ci.yml` — lint, test:cov, migrate, build
