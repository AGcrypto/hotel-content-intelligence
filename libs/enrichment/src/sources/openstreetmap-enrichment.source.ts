import { Injectable } from '@nestjs/common';
import { ContentProvider } from '@prisma/client';
import {
  EnrichmentContext,
  EnrichmentFieldResult,
  IEnrichmentSource,
} from '../interfaces/enrichment-source.interface';
import { isMockDataMode } from '@hotelier/common';
import { ConfigService } from '@nestjs/config';
import { EnrichmentRateLimiterService } from '../services/enrichment-rate-limiter.service';

/** Overpass API — resort POI and coastline proximity */
@Injectable()
export class OpenStreetMapEnrichmentSource implements IEnrichmentSource {
  readonly provider = ContentProvider.OPENSTREETMAP;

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

    if (!context.latitude || !context.longitude) return [];

    try {
      const lat = context.latitude;
      const lon = context.longitude;
      const query = `
        [out:json][timeout:15];
        (
          node["natural"="beach"](around:2000,${lat},${lon});
          way["natural"="beach"](around:2000,${lat},${lon});
          node["leisure"="water_park"](around:3000,${lat},${lon});
        );
        out center 5;
      `;

      const response = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: `data=${encodeURIComponent(query)}`,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        signal: AbortSignal.timeout(20000),
      });

      if (!response.ok) return [];

      const data = (await response.json()) as OverpassResponse;
      const elements = data.elements ?? [];

      const beaches = elements.filter(
        (e) => e.tags?.natural === 'beach',
      ).length;
      const waterparks = elements.filter(
        (e) => e.tags?.leisure === 'water_park',
      ).length;

      const fields: EnrichmentFieldResult[] = [];

      if (beaches > 0) {
        fields.push({
          fieldName: 'nearby_beaches_count',
          value: beaches,
          source: this.provider,
          sourcePriority: 15,
          reliabilityScore: 70,
          confidence: 'MEDIUM',
          capturedAt: new Date(),
        });
      }

      if (waterparks > 0) {
        fields.push({
          fieldName: 'has_waterpark_nearby',
          value: true,
          source: this.provider,
          sourcePriority: 15,
          reliabilityScore: 65,
          confidence: 'MEDIUM',
          capturedAt: new Date(),
        });
      }

      return fields;
    } catch {
      return [];
    }
  }
}

interface OverpassResponse {
  elements?: Array<{
    tags?: Record<string, string>;
  }>;
}
