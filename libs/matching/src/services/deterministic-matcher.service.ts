import { Injectable } from '@nestjs/common';
import {
  MatchCandidate,
  ScoringBreakdown,
  SupplierMatchInput,
} from '@hotelier/common';
import { GeoDistanceService } from '@hotelier/geo';

@Injectable()
export class DeterministicMatcherService {
  constructor(private readonly geoDistance: GeoDistanceService) {}

  match(
    supplier: SupplierMatchInput,
    candidates: MatchCandidate[],
    geoRadiusMeters: number,
  ): { candidate: MatchCandidate; breakdown: ScoringBreakdown } | null {
    for (const candidate of candidates) {
      const breakdown = this.scoreCandidate(supplier, candidate, geoRadiusMeters);
      if (breakdown.total >= 95) {
        return { candidate, breakdown };
      }
    }
    return null;
  }

  scoreCandidate(
    supplier: SupplierMatchInput,
    candidate: MatchCandidate,
    geoRadiusMeters: number,
  ): ScoringBreakdown {
    const breakdown: ScoringBreakdown = {
      total: 0,
      level: 'DETERMINISTIC',
    };

    if (supplier.normalizedName === candidate.normalizedName) {
      breakdown.nameExact = 100;
    }

    if (
      supplier.countryCode &&
      candidate.countryCode &&
      supplier.countryCode.toUpperCase() === candidate.countryCode.toUpperCase()
    ) {
      breakdown.countryMatch = 100;
    }

    if (
      supplier.cityName &&
      candidate.cityName &&
      supplier.cityName.toLowerCase() === candidate.cityName.toLowerCase()
    ) {
      breakdown.cityMatch = 100;
    }

    if (
      supplier.latitude !== undefined &&
      supplier.longitude !== undefined &&
      candidate.latitude !== undefined &&
      candidate.longitude !== undefined
    ) {
      breakdown.geoDistance = this.geoDistance.proximityScore(
        { latitude: supplier.latitude, longitude: supplier.longitude },
        { latitude: candidate.latitude, longitude: candidate.longitude },
        geoRadiusMeters,
      );
    }

    const parts = [
      breakdown.nameExact,
      breakdown.countryMatch,
      breakdown.cityMatch,
      breakdown.geoDistance,
    ].filter((p): p is number => p !== undefined);

    breakdown.total =
      parts.length > 0
        ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length)
        : 0;

    return breakdown;
  }
}
