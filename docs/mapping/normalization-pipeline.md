# Normalization Pipeline

Location: `libs/normalization`, orchestrated by `libs/ingestion`

## Hotel Name Pipeline

1. Trim & lowercase
2. Unicode NFKC normalization
3. Transliteration (Cyrillic, Turkish, etc.)
4. Punctuation removal
5. Stop word removal (`hotel`, `resort`, `отель`, …)
6. Token join → `normalizedName`

## Eligibility Filter

Applied **before** supplier upsert:

- Star rating ∈ {4, 5}
- Country ∈ priority list, ∉ excluded (RU, …)
- Property type ∉ {hostel, apartment, …}

## Brand Extraction

`BrandNormalizerService` maps aliases (Hilton, Rixos, Maxx Royal) from hotel names.

## Tests

90%+ coverage target — see `libs/normalization/**/*.spec.ts`
