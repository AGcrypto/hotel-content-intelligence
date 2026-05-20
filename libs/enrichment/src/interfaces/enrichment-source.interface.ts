import { ContentProvider } from '@prisma/client';

export interface EnrichmentFieldResult {
  fieldName: string;
  value: unknown;
  source: ContentProvider;
  sourcePriority: number;
  reliabilityScore: number;
  confidence: 'VERIFIED' | 'HIGH' | 'MEDIUM' | 'LOW' | 'AI_GENERATED';
  capturedAt: Date;
}

export interface IEnrichmentSource {
  readonly provider: ContentProvider;
  enrich(masterHotelId: string, context: EnrichmentContext): Promise<EnrichmentFieldResult[]>;
}

export interface EnrichmentContext {
  canonicalName: string;
  countryCode?: string;
  cityName?: string;
  latitude?: number;
  longitude?: number;
}
