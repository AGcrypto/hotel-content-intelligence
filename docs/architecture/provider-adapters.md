# Provider Adapters

Location: `libs/providers`

## Interface

```typescript
interface IHotelProvider {
  provider: ContentProvider;
  fetchIncrementalBatch(options): Promise<ProviderSyncPage>;
  fetchHotelById(externalId): Promise<RawSupplierHotelPayload | null>;
  healthCheck(): Promise<boolean>;
}
```

## Implemented

- **Sletat** — `SletatProvider` with incremental cursor sync

## Planned (Registry Ready)

Expedia, Hotelbeds, DOTW, Ratehawk, WebBeds, Juniper, Booking, Agoda, Google Hotels, custom XML.

Register in `ProviderRegistryService`:

```typescript
this.register(expediaProvider);
```
