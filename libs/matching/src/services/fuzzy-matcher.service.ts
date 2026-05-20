import { Injectable } from '@nestjs/common';
import levenshtein from 'fast-levenshtein';
import jaroWinkler from 'jaro-winkler';
import {
  MatchCandidate,
  ScoringBreakdown,
  SupplierMatchInput,
} from '@hotelier/common';
import { HotelNameNormalizerService } from '@hotelier/normalization';
import { GeoDistanceService } from '@hotelier/geo';

@Injectable()
export class FuzzyMatcherService {
  constructor(
    private readonly nameNormalizer: HotelNameNormalizerService,
    private readonly geoDistance: GeoDistanceService,
  ) {}

  findBestMatch(
    supplier: SupplierMatchInput,
    candidates: MatchCandidate[],
    geoRadiusMeters: number,
  ): { candidate: MatchCandidate; breakdown: ScoringBreakdown } | null {
    let best: { candidate: MatchCandidate; breakdown: ScoringBreakdown } | null =
      null;

    for (const candidate of candidates) {
      const breakdown = this.scoreCandidate(supplier, candidate, geoRadiusMeters);
      if (!best || breakdown.total > best.breakdown.total) {
        best = { candidate, breakdown };
      }
    }

    return best;
  }

  scoreCandidate(
    supplier: SupplierMatchInput,
    candidate: MatchCandidate,
    geoRadiusMeters: number,
  ): ScoringBreakdown {
    const maxLen = Math.max(
      supplier.normalizedName.length,
      candidate.normalizedName.length,
      1,
    );
    const levDist = levenshtein.get(supplier.normalizedName, candidate.normalizedName);
    const nameLev = Math.round(100 * (1 - levDist / maxLen));

    const nameJw = Math.round(
      jaroWinkler(supplier.normalizedName, candidate.normalizedName) * 100,
    );

    const nameToken = Math.round(
      this.nameNormalizer.tokenSimilarity(supplier.name, candidate.canonicalName) *
        100,
    );

    const nameCosine = Math.round(
      this.nameNormalizer.cosineSimilarity(supplier.name, candidate.canonicalName) *
        100,
    );

    let geoDistance: number | undefined;
    if (
      supplier.latitude !== undefined &&
      supplier.longitude !== undefined &&
      candidate.latitude !== undefined &&
      candidate.longitude !== undefined
    ) {
      geoDistance = this.geoDistance.proximityScore(
        { latitude: supplier.latitude, longitude: supplier.longitude },
        { latitude: candidate.latitude, longitude: candidate.longitude },
        geoRadiusMeters,
      );
    }

    const scores = [nameLev, nameJw, nameToken, nameCosine, geoDistance].filter(
      (s): s is number => s !== undefined,
    );
    const total =
      scores.length > 0
        ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        : 0;

    return {
      nameFuzzy: nameLev,
      nameJaroWinkler: nameJw,
      nameToken,
      nameCosine,
      geoDistance,
      total,
      level: 'FUZZY',
    };
  }
}
