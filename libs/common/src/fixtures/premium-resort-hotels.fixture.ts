import { RawSupplierHotelPayload } from '../types/ingestion.types';

/** Built-in 4–5★ resort catalog — no API keys required */
export const PREMIUM_RESORT_FIXTURES: RawSupplierHotelPayload[] = [
  {
    externalId: '1001',
    name: 'Rixos Premium Belek',
    starRating: 5,
    countryCode: 'TR',
    cityName: 'Belek',
    address: 'Belek Turizm Merkezi, Antalya',
    latitude: 36.8625,
    longitude: 31.0556,
    amenities: ['pool', 'spa', 'private_beach', 'all_inclusive', 'kids_club'],
    photos: [{ url: 'https://picsum.photos/seed/rixos-belek/1920/1080', category: 'EXTERIOR' }],
    metadata: { source: 'fixture', resort: true },
  },
  {
    externalId: '1002',
    name: 'Maxx Royal Belek Golf Resort',
    starRating: 5,
    countryCode: 'TR',
    cityName: 'Belek',
    latitude: 36.865,
    longitude: 31.06,
    amenities: ['golf', 'spa', 'beach', 'ultra_all_inclusive'],
    metadata: { source: 'fixture' },
  },
  {
    externalId: '1003',
    name: 'Hilton Hotel Tashkent City',
    starRating: 5,
    countryCode: 'TR',
    cityName: 'Belek',
    latitude: 36.863,
    longitude: 31.056,
    amenities: ['pool', 'spa', 'beach'],
    metadata: { source: 'fixture', alias_test: 'hilton_tashkent_variant' },
  },
  {
    externalId: '2001',
    name: 'Atlantis The Palm',
    starRating: 5,
    countryCode: 'AE',
    cityName: 'Dubai',
    latitude: 25.1304,
    longitude: 55.1172,
    amenities: ['waterpark', 'beach', 'aquarium', 'private_beach'],
    metadata: { source: 'fixture' },
  },
  {
    externalId: '2002',
    name: 'Burj Al Arab Jumeirah',
    starRating: 5,
    countryCode: 'AE',
    cityName: 'Dubai',
    latitude: 25.1412,
    longitude: 55.1853,
    amenities: ['spa', 'beach', 'luxury', 'butler'],
    metadata: { source: 'fixture' },
  },
  {
    externalId: '3001',
    name: 'Conrad Maldives Rangali Island',
    starRating: 5,
    countryCode: 'MV',
    cityName: 'South Ari Atoll',
    latitude: 3.6167,
    longitude: 72.7167,
    amenities: ['overwater_villa', 'diving', 'reef', 'spa'],
    metadata: { source: 'fixture', overwater: true },
  },
  {
    externalId: '4001',
    name: 'Four Seasons Resort Bali at Sayan',
    starRating: 5,
    countryCode: 'ID',
    cityName: 'Bali',
    latitude: -8.5069,
    longitude: 115.2625,
    amenities: ['spa', 'pool', 'jungle', 'wellness'],
    metadata: { source: 'fixture' },
  },
];

export function filterFixturesByCountry(
  hotels: RawSupplierHotelPayload[],
  countryCodes?: string[],
): RawSupplierHotelPayload[] {
  if (!countryCodes?.length) return hotels;
  return hotels.filter((h) => h.countryCode && countryCodes.includes(h.countryCode));
}
