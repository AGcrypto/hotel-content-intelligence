/** Priority tourism & resort markets — 4/5 star inventory focus */
export const PRIORITY_COUNTRY_CODES = new Set([
  'TR', // Turkey
  'AE', // UAE
  'TH', // Thailand
  'MV', // Maldives
  'ID', // Indonesia
  'VN', // Vietnam
  'EG', // Egypt
  'QA', // Qatar
  'SA', // Saudi Arabia (tourism zones)
  'GR', // Greece
  'CY', // Cyprus
  'IT', // Italy resort regions
  'ES', // Spain resort regions
  'FR', // France Riviera
  'ME', // Montenegro
  'SC', // Seychelles
  'MU', // Mauritius
  'TZ', // Zanzibar
  'LK', // Sri Lanka
  'MY', // Malaysia
  'SG', // Singapore
  'MX', // Mexico resort regions
  'DO', // Dominican Republic
]);

/** Excluded markets at current stage */
export const EXCLUDED_COUNTRY_CODES = new Set([
  'RU', // Russia
  'BY', // Belarus
  'KZ', // Kazakhstan (CIS domestic)
  'UZ', // Uzbekistan (domestic focus excluded from priority ingest)
]);

export const PRIORITY_RESORT_REGIONS: Record<string, string[]> = {
  TR: ['Antalya', 'Bodrum', 'Belek', 'Kemer', 'Marmaris', 'Fethiye'],
  AE: ['Dubai', 'Abu Dhabi', 'Ras Al Khaimah'],
  TH: ['Phuket', 'Krabi', 'Koh Samui', 'Pattaya', 'Hua Hin'],
  ID: ['Bali', 'Lombok', 'Gili'],
  MV: ['Male Atoll', 'Ari Atoll', 'Baa Atoll'],
  EG: ['Hurghada', 'Sharm El Sheikh', 'Marsa Alam'],
  GR: ['Crete', 'Rhodes', 'Santorini', 'Mykonos', 'Corfu'],
  ES: ['Mallorca', 'Ibiza', 'Marbella', 'Tenerife'],
  FR: ['Côte d\'Azur', 'Nice', 'Cannes', 'Saint-Tropez'],
};

export const ALLOWED_STAR_RATINGS = new Set([4, 5]);

export const EXCLUDED_PROPERTY_TYPES = new Set([
  'hostel',
  'apartment',
  'guesthouse',
  'guest house',
  'capsule',
  'motel',
  'budget',
  'b&b',
  'bed and breakfast',
]);
