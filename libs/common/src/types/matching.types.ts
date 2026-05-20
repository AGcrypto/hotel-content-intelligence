export interface MatchCandidate {
  masterHotelId: string;
  canonicalName: string;
  normalizedName: string;
  latitude?: number;
  longitude?: number;
  countryCode?: string;
  cityName?: string;
}

export interface SupplierMatchInput {
  supplierHotelId: string;
  name: string;
  normalizedName: string;
  latitude?: number;
  longitude?: number;
  countryCode?: string;
  cityName?: string;
}

export interface ScoringBreakdown {
  nameExact?: number;
  nameFuzzy?: number;
  nameToken?: number;
  nameJaroWinkler?: number;
  nameCosine?: number;
  geoDistance?: number;
  countryMatch?: number;
  cityMatch?: number;
  semantic?: number;
  photo?: number;
  total: number;
  level: 'DETERMINISTIC' | 'FUZZY' | 'SEMANTIC' | 'PHOTO' | 'MANUAL';
}

export interface MatchResult {
  masterHotelId: string | null;
  confidenceScore: number;
  scoringBreakdown: ScoringBreakdown;
  matchLevel: ScoringBreakdown['level'];
  action: 'AUTO_MAP' | 'MANUAL_REVIEW' | 'REJECT' | 'CREATE_NEW';
}

export type MappingAction = MatchResult['action'];

export interface ThresholdConfig {
  autoMap: number;
  manualReview: number;
  reject: number;
}
