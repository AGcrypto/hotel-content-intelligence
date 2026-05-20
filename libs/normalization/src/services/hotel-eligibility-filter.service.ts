import { Injectable } from '@nestjs/common';
import {
  ALLOWED_STAR_RATINGS,
  EXCLUDED_COUNTRY_CODES,
  EXCLUDED_PROPERTY_TYPES,
  PRIORITY_COUNTRY_CODES,
} from '@hotelier/common';
import { EligibilityResult } from '../interfaces/normalization-result.interface';

export interface EligibilityInput {
  starRating?: number;
  countryCode?: string;
  propertyType?: string;
  name?: string;
}

@Injectable()
export class HotelEligibilityFilterService {
  /**
   * Business scope: 4-5 star premium resort inventory in priority tourism markets.
   */
  evaluate(input: EligibilityInput): EligibilityResult {
    const reasons: string[] = [];

    if (input.starRating !== undefined && !ALLOWED_STAR_RATINGS.has(input.starRating)) {
      reasons.push(`star_rating_${input.starRating}_not_allowed`);
    }

    if (input.countryCode) {
      const cc = input.countryCode.toUpperCase();
      if (EXCLUDED_COUNTRY_CODES.has(cc)) {
        reasons.push(`country_${cc}_excluded`);
      }
      if (!PRIORITY_COUNTRY_CODES.has(cc)) {
        reasons.push(`country_${cc}_not_priority`);
      }
    }

    if (input.propertyType) {
      const pt = input.propertyType.toLowerCase();
      for (const excluded of EXCLUDED_PROPERTY_TYPES) {
        if (pt.includes(excluded)) {
          reasons.push(`property_type_${excluded}_excluded`);
          break;
        }
      }
    }

    if (input.name) {
      const lower = input.name.toLowerCase();
      for (const excluded of EXCLUDED_PROPERTY_TYPES) {
        if (lower.includes(excluded)) {
          reasons.push(`name_contains_${excluded}`);
          break;
        }
      }
    }

    return { eligible: reasons.length === 0, reasons };
  }

  isPriorityCountry(countryCode: string): boolean {
    return PRIORITY_COUNTRY_CODES.has(countryCode.toUpperCase());
  }
}
