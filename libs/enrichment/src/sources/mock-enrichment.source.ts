import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BeachDistanceCategory, BeachSurface, BeachType, ContentProvider } from '@prisma/client';
import { isMockDataMode } from '@hotelier/common';
import {
  EnrichmentContext,
  EnrichmentFieldResult,
  IEnrichmentSource,
} from '../interfaces/enrichment-source.interface';

/** Offline enrichment — beach/resort/geo fields without Google/OSM keys */
@Injectable()
export class MockEnrichmentSource implements IEnrichmentSource {
  readonly provider = ContentProvider.INTERNAL;

  constructor(private readonly config: ConfigService) {}

  isEnabled(): boolean {
    return isMockDataMode(this.config);
  }

  async enrich(
    _masterHotelId: string,
    context: EnrichmentContext,
  ): Promise<EnrichmentFieldResult[]> {
    if (!this.isEnabled()) return [];

    const isMaldives = context.countryCode === 'MV';
    const isTurkeyResort = context.countryCode === 'TR';
    const isUae = context.countryCode === 'AE';

    const fields: EnrichmentFieldResult[] = [
      this.field('enrichment_mode', 'mock', 100, 'VERIFIED'),
    ];

    if (isMaldives || isTurkeyResort || isUae) {
      fields.push(
        this.field(
          'beach',
          {
            beachType: isMaldives ? BeachType.PRIVATE : BeachType.SHARED,
            beachDistanceCategory: BeachDistanceCategory.BEACHFRONT,
            beachSurface: isMaldives ? BeachSurface.WHITE_SAND : BeachSurface.SAND,
            familyBeachSuitable: true,
            snorkelingSuitable: isMaldives,
            divingSuitable: isMaldives,
            beachQualityScore: 88,
          },
          75,
          'MEDIUM',
        ),
      );
    }

    if (context.canonicalName.toLowerCase().includes('rixos') || context.canonicalName.toLowerCase().includes('maxx')) {
      fields.push(
        this.field(
          'resort_infrastructure',
          {
            hasWaterpark: false,
            hasKidsClub: true,
            hasGolf: context.canonicalName.toLowerCase().includes('golf'),
            hasUltraAllInclusive: true,
          },
          75,
          'MEDIUM',
        ),
      );
    }

    if (context.latitude && context.longitude) {
      fields.push(
        this.field(
          'geo',
          { lat: context.latitude, lng: context.longitude, precision: 'fixture' },
          70,
          'MEDIUM',
        ),
      );
    }

    return fields;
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
      sourcePriority: 50,
      reliabilityScore: reliability,
      confidence,
      capturedAt: new Date(),
    };
  }
}
