# Prisma Schema

Location: `prisma/schema.prisma`

## Commands

```bash
npx prisma generate
npx prisma migrate dev
npx prisma migrate deploy   # production
npx prisma studio
```

## Extensions

- `postgis` — geo queries
- `uuid-ossp` — UUID generation

## Key Enums

- `ContentProvider` — SLETAT, EXPEDIA, GOOGLE_PLACES, AI_GENERATED, …
- `MatchLevel` — DETERMINISTIC, FUZZY, SEMANTIC, PHOTO, MANUAL
- `MappingStatus` — UNMAPPED, AUTO_MAPPED, PENDING_REVIEW, …
- `PhotoCategory` — BEACH, POOL, AERIAL, OVERWATER_VILLA, …

## Room Mapping Preparation

`hotel_room_types` and `hotel_rooms` with `normalizedName`, `bedConfiguration`, `viewType`, `mealPlan` support future room-level intelligence without schema changes.
