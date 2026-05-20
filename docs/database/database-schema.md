# Database Schema

## Entity Relationship (Core)

```mermaid
erDiagram
    MasterHotel ||--o{ HotelSupplierMapping : has
    SupplierHotel ||--|| HotelSupplierMapping : maps_to
    MasterHotel ||--o| HotelGeoData : has
    MasterHotel ||--o{ HotelPhoto : has
    MasterHotel ||--o{ HotelDescription : has
    MasterHotel ||--o| ResortBeachInfo : has
    MasterHotel ||--o| ResortInfrastructure : has
    SupplierHotel ||--o{ SupplierRawPayload : stores
    MasterHotel ||--o| HotelQualityScore : has
```

## Tables

| Table | Purpose |
|-------|---------|
| `master_hotels` | Canonical hotel entity |
| `supplier_hotels` | Per-provider hotel record |
| `hotel_supplier_mappings` | Mapping with confidence |
| `supplier_raw_payloads` | Immutable raw JSON |
| `hotel_photos` | Media metadata (blobs in S3) |
| `resort_beach_info` | Beach intelligence |
| `resort_infrastructure` | Waterpark, villas, AI, etc. |
| `canonical_field_attributions` | Per-field source tracking |
| `content_source_configs` | source_priority, reliability |

## PostGIS

`hotel_geo_data.location` and `supplier_hotel_geo.location` are `geography(POINT, 4326)` with GIST indexes — added via SQL migration.

See [prisma-schema.md](./prisma-schema.md) for Prisma details.
