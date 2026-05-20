import { Injectable } from '@nestjs/common';
import { HotelNameNormalizerService } from './hotel-name-normalizer.service';

const BRAND_ALIASES: Record<string, string> = {
  'hilton hotels': 'Hilton',
  hilton: 'Hilton',
  'marriott international': 'Marriott',
  marriott: 'Marriott',
  hyatt: 'Hyatt',
  accor: 'Accor',
  rixos: 'Rixos',
  'maxx royal': 'Maxx Royal',
  'four seasons': 'Four Seasons',
  'ritz-carlton': 'Ritz-Carlton',
  'st regis': 'St. Regis',
  'waldorf astoria': 'Waldorf Astoria',
  kempinski: 'Kempinski',
  'jumeirah group': 'Jumeirah',
  jumeirah: 'Jumeirah',
  'anantara hotels': 'Anantara',
  anantara: 'Anantara',
  'mandarin oriental': 'Mandarin Oriental',
  'peninsula hotels': 'Peninsula',
};

@Injectable()
export class BrandNormalizerService {
  constructor(private readonly nameNormalizer: HotelNameNormalizerService) {}

  normalizeBrand(rawBrand: string): string {
    const key = this.nameNormalizer.normalize(rawBrand).normalized;
    return BRAND_ALIASES[key] ?? this.toTitleCase(rawBrand.trim());
  }

  extractBrandFromName(hotelName: string): string | null {
    const normalized = this.nameNormalizer.normalize(hotelName).normalized;
    for (const [alias, brand] of Object.entries(BRAND_ALIASES)) {
      if (normalized.includes(alias)) {
        return brand;
      }
    }
    return null;
  }

  private toTitleCase(s: string): string {
    return s.replace(/\b\w/g, (c) => c.toUpperCase());
  }
}
