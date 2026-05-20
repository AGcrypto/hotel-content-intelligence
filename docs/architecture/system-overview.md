# System Overview

## Purpose

Build a **premium resort content database** — not a simple hotel importer. The platform:

- Aggregates supplier hotels into one **canonical master catalog**
- Enriches insufficient supplier data (Sletat) from external sources
- Scores mapping confidence with full audit trail
- Supports beach/resort intelligence for luxury OTA use cases

## Business Scope

| Included | Excluded |
|----------|----------|
| 4–5 star hotels | 1–3 star, hostels, apartments |
| Priority resort markets (TR, AE, MV, …) | Russia, CIS domestic, non-tourist regions |

## Core Entities

- **MasterHotel** — single canonical entity per physical property
- **SupplierHotel** — provider-specific record
- **HotelSupplierMapping** — link with confidence score & breakdown
- **SupplierRawPayload** — immutable versioned JSON for replay

## Pipeline Stages

1. Ingest → raw payload stored
2. Normalize → eligibility filter, name normalization
3. Map → master hotel create or link
4. Enrich → descriptions, beach, infrastructure, AI summaries
5. Media → photos with pHash dedup
6. Index → OpenSearch for search/filters
