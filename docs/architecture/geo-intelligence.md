# Geo Intelligence

Location: `libs/geo`, `hotel_geo_data` + PostGIS

## Stored Fields

- lat/lng, geohash (precision 9)
- country, city, district, resort district
- PostGIS `location` geography point

## Distance Calculations

`GeoDistanceService` — Haversine meters for matching proximity scoring.

## Resort Geo Enrichment

`resort_geo_enrichment`: distance to sea, airport, coastline proximity, island classification, sunset/sunrise side.

## Nearby POI

`hotel_geo_data.nearby_poi` — JSON from Google Places / OSM enrichment.
