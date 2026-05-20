# Event Flow

## Domain Events

Defined in `libs/events/src/constants/domain-events.ts`:

- `supplier.hotel.ingested`
- `master.hotel.created`
- `hotel.mapped`
- `hotel.mapping.review_required`
- `hotel.enriched`
- `hotel.indexed`

## Transport

| Mode | When |
|------|------|
| Structured logs | Always |
| Redis pub/sub | Current default |
| Kafka | `KAFKA_ENABLED=true` (stub ready) |

## Future Kafka Topics

One topic per event type or consolidated `hotel.domain.events` with type header.
