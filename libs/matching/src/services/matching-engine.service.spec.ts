import { MatchingEngineService } from './matching-engine.service';
import { DeterministicMatcherService } from './deterministic-matcher.service';
import { FuzzyMatcherService } from './fuzzy-matcher.service';
import { SemanticMatcherService } from './semantic-matcher.service';
import { ConfidenceScorerService } from './confidence-scorer.service';
import { HotelNameNormalizerService } from '@hotelier/normalization';
import { GeoDistanceService } from '@hotelier/geo';
import { MatchCandidate, SupplierMatchInput } from '@hotelier/common';

describe('MatchingEngineService', () => {
  let engine: MatchingEngineService;
  const config = {
    autoMap: 90,
    manualReview: 70,
    reject: 40,
    geoRadiusMeters: 500,
  };

  const candidates: MatchCandidate[] = [
    {
      masterHotelId: 'master-1',
      canonicalName: 'Hilton Tashkent City',
      normalizedName: 'hilton tashkent city',
      latitude: 41.2995,
      longitude: 69.2401,
      countryCode: 'UZ',
      cityName: 'Tashkent',
    },
  ];

  beforeEach(() => {
    const nameNormalizer = new HotelNameNormalizerService();
    const geoDistance = new GeoDistanceService();
    engine = new MatchingEngineService(
      new DeterministicMatcherService(geoDistance),
      new FuzzyMatcherService(nameNormalizer, geoDistance),
      new SemanticMatcherService(),
      new ConfidenceScorerService(),
    );
  });

  it('auto-maps exact duplicate names', async () => {
    const supplier: SupplierMatchInput = {
      supplierHotelId: 'sup-1',
      name: 'Hilton Hotel Tashkent City',
      normalizedName: 'hilton tashkent city',
      latitude: 41.2995,
      longitude: 69.2401,
      countryCode: 'UZ',
      cityName: 'Tashkent',
    };

    const result = await engine.match(supplier, candidates, config);
    expect(result.masterHotelId).toBe('master-1');
    expect(result.confidenceScore).toBeGreaterThanOrEqual(90);
    expect(result.action).toBe('AUTO_MAP');
  });

  it('creates new master when no candidates', async () => {
    const supplier: SupplierMatchInput = {
      supplierHotelId: 'sup-2',
      name: 'Unknown Resort Maldives',
      normalizedName: 'unknown resort maldives',
      latitude: 3.2028,
      longitude: 73.2207,
      countryCode: 'MV',
    };

    const result = await engine.match(supplier, [], config);
    expect(result.masterHotelId).toBeNull();
    expect(result.action).toBe('CREATE_NEW');
  });

  it('detects multilingual near-duplicate', async () => {
    const supplier: SupplierMatchInput = {
      supplierHotelId: 'sup-3',
      name: 'Rixos Premium Belek',
      normalizedName: 'rixos premium belek',
      latitude: 36.8625,
      longitude: 31.0556,
      countryCode: 'TR',
      cityName: 'Belek',
    };

    const trCandidates: MatchCandidate[] = [
      {
        masterHotelId: 'master-rixos',
        canonicalName: 'Rixos Premium Belek Antalya',
        normalizedName: 'rixos premium belek',
        latitude: 36.8625,
        longitude: 31.0556,
        countryCode: 'TR',
        cityName: 'Belek',
      },
    ];

    const result = await engine.match(supplier, trCandidates, config);
    expect(result.masterHotelId).toBe('master-rixos');
    expect(result.confidenceScore).toBeGreaterThan(70);
  });
});
