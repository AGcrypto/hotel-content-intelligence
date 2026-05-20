import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ContentProvider } from '@prisma/client';
import {
  EnrichmentContext,
  EnrichmentFieldResult,
  IEnrichmentSource,
} from '../interfaces/enrichment-source.interface';
import { isMockDataMode } from '@hotelier/common';
import { EnrichmentRateLimiterService } from '../services/enrichment-rate-limiter.service';

@Injectable()
export class GooglePlacesEnrichmentSource implements IEnrichmentSource {
  readonly provider = ContentProvider.GOOGLE_PLACES;

  constructor(
    private readonly config: ConfigService,
    private readonly rateLimiter: EnrichmentRateLimiterService,
  ) {}

  async enrich(
    _masterHotelId: string,
    context: EnrichmentContext,
  ): Promise<EnrichmentFieldResult[]> {
    if (isMockDataMode(this.config)) return [];

    await this.rateLimiter.acquire(this.provider);

    const apiKey = this.config.get<string>('GOOGLE_PLACES_API_KEY');
    if (!apiKey || !context.latitude || !context.longitude) {
      return [];
    }

    try {
      const query = encodeURIComponent(`${context.canonicalName} ${context.cityName ?? ''}`);
      const url =
        `https://maps.googleapis.com/maps/api/place/textsearch/json` +
        `?query=${query}&location=${context.latitude},${context.longitude}&radius=500&key=${apiKey}`;

      const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) return [];

      const data = (await response.json()) as GooglePlacesResponse;
      const place = data.results?.[0];
      if (!place) return [];

      const fields: EnrichmentFieldResult[] = [];

      if (place.formatted_address) {
        fields.push(this.field('address', place.formatted_address, 92, 'HIGH'));
      }
      if (place.geometry?.location) {
        fields.push(
          this.field(
            'geo',
            { lat: place.geometry.location.lat, lng: place.geometry.location.lng },
            92,
            'HIGH',
          ),
        );
      }
      if (place.rating) {
        fields.push(this.field('google_rating', place.rating, 85, 'MEDIUM'));
      }

      return fields;
    } catch {
      return [];
    }
  }

  private field(
    fieldName: string,
    value: unknown,
    reliability: number,
    confidence: EnrichmentFieldResult['confidence'],
  ): EnrichmentFieldResult {
    return {
      fieldName,
      value,
      source: this.provider,
      sourcePriority: 2,
      reliabilityScore: reliability,
      confidence,
      capturedAt: new Date(),
    };
  }
}

interface GooglePlacesResponse {
  results?: Array<{
    formatted_address?: string;
    rating?: number;
    geometry?: { location: { lat: number; lng: number } };
  }>;
}
