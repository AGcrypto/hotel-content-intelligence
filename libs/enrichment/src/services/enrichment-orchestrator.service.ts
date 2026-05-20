import { Injectable } from '@nestjs/common';
import { StructuredLogger } from '@hotelier/common';
import { PrismaService } from '@hotelier/database';
import { CanonicalContentResolverService } from './canonical-content-resolver.service';
import { AiContentGeneratorService } from './ai-content-generator.service';
import { ResortIntelligenceService } from './resort-intelligence.service';
import { GooglePlacesEnrichmentSource } from '../sources/google-places-enrichment.source';
import { OpenStreetMapEnrichmentSource } from '../sources/openstreetmap-enrichment.source';
import { MockEnrichmentSource } from '../sources/mock-enrichment.source';
import { EnrichmentContext } from '../interfaces/enrichment-source.interface';
import { BeachDistanceCategory, BeachSurface, BeachType, ContentProvider } from '@prisma/client';
import { HotelTaxonomyService } from './hotel-taxonomy.service';

@Injectable()
export class EnrichmentOrchestratorService {
  private readonly logger = new StructuredLogger({ service: 'enrichment-orchestrator' });

  constructor(
    private readonly prisma: PrismaService,
    private readonly canonicalResolver: CanonicalContentResolverService,
    private readonly aiGenerator: AiContentGeneratorService,
    private readonly resortIntelligence: ResortIntelligenceService,
    private readonly googlePlaces: GooglePlacesEnrichmentSource,
    private readonly openStreetMap: OpenStreetMapEnrichmentSource,
    private readonly mockEnrichment: MockEnrichmentSource,
    private readonly taxonomy: HotelTaxonomyService,
  ) {}

  async enrichMasterHotel(masterHotelId: string): Promise<void> {
    const master = await this.prisma.masterHotel.findUniqueOrThrow({
      where: { id: masterHotelId },
      include: { geoData: true, amenities: true, beachInfo: true },
    });

    this.logger.info('Starting enrichment', { hotelId: masterHotelId });

    const context: EnrichmentContext = {
      canonicalName: master.canonicalName,
      countryCode: master.geoData?.countryCode,
      cityName: master.geoData?.cityName ?? undefined,
      latitude: master.geoData ? Number(master.geoData.latitude) : undefined,
      longitude: master.geoData ? Number(master.geoData.longitude) : undefined,
    };

    await this.runExternalSources(masterHotelId, context);
    await this.applyMockResortSignals(masterHotelId, context);

    await this.aiGenerator.generateMultilingualSummaries(masterHotelId, {
      name: master.canonicalName,
      city: context.cityName,
      country: master.geoData?.countryName ?? undefined,
      amenities: master.amenities.map((a) => a.amenityName),
    });

    await this.applyOsmResortSignals(masterHotelId, context);
    await this.calculateQualityScore(masterHotelId);
    await this.resortIntelligence.syncMasterHotelFlags(masterHotelId);
    await this.taxonomy.applyTagsFromContent(masterHotelId);

    this.logger.info('Enrichment completed', { hotelId: masterHotelId });
  }

  private async runExternalSources(masterHotelId: string, context: EnrichmentContext) {
    const sources = [this.mockEnrichment, this.googlePlaces, this.openStreetMap];

    for (const source of sources) {
      try {
        const fields = await source.enrich(masterHotelId, context);
        for (const field of fields) {
          await this.canonicalResolver.resolveField(masterHotelId, field.fieldName, [field]);
        }
      } catch (err) {
        this.logger.warn('Enrichment source failed', {
          provider: source.provider,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }

  private async applyMockResortSignals(masterHotelId: string, context: EnrichmentContext) {
    if (!this.mockEnrichment.isEnabled()) return;

    const fields = await this.mockEnrichment.enrich(masterHotelId, context);
    const beachField = fields.find((f) => f.fieldName === 'beach');
    if (beachField && typeof beachField.value === 'object' && beachField.value !== null) {
      const b = beachField.value as Record<string, unknown>;
      await this.resortIntelligence.upsertBeachInfo(masterHotelId, {
        beachType: b.beachType as BeachType | undefined,
        beachDistanceCategory: b.beachDistanceCategory as BeachDistanceCategory | undefined,
        beachSurface: b.beachSurface as BeachSurface | undefined,
        familyBeachSuitable: b.familyBeachSuitable as boolean | undefined,
        snorkelingSuitable: b.snorkelingSuitable as boolean | undefined,
        divingSuitable: b.divingSuitable as boolean | undefined,
        beachQualityScore: b.beachQualityScore as number | undefined,
        source: ContentProvider.INTERNAL,
      });
    }

    const infraField = fields.find((f) => f.fieldName === 'resort_infrastructure');
    if (infraField && typeof infraField.value === 'object' && infraField.value !== null) {
      await this.resortIntelligence.upsertResortInfrastructure(
        masterHotelId,
        infraField.value as Record<string, unknown>,
        ContentProvider.INTERNAL,
      );
    }
  }

  private async applyOsmResortSignals(masterHotelId: string, context: EnrichmentContext) {
    const osmFields = await this.openStreetMap.enrich(masterHotelId, context);
    const hasWaterpark = osmFields.some((f) => f.fieldName === 'has_waterpark_nearby');
    if (hasWaterpark) {
      await this.resortIntelligence.upsertResortInfrastructure(
        masterHotelId,
        { hasWaterpark: true },
        'OPENSTREETMAP',
      );
    }
  }

  private async calculateQualityScore(masterHotelId: string) {
    const [photos, descriptions, amenities, rooms, mapping, beach] = await Promise.all([
      this.prisma.hotelPhoto.count({ where: { masterHotelId, isDuplicate: false } }),
      this.prisma.hotelDescription.count({ where: { masterHotelId, isCanonical: true } }),
      this.prisma.hotelAmenity.count({ where: { masterHotelId } }),
      this.prisma.hotelRoom.count({ where: { masterHotelId } }),
      this.prisma.hotelSupplierMapping.findFirst({ where: { masterHotelId } }),
      this.prisma.resortBeachInfo.findUnique({ where: { masterHotelId } }),
    ]);

    const photoScore = Math.min(100, photos * 5);
    const descriptionScore = Math.min(100, descriptions * 25);
    const amenitiesScore = Math.min(100, amenities * 3);
    const roomScore = Math.min(100, rooms * 10);
    const mappingScore = mapping ? Number(mapping.confidenceScore) : 0;
    const beachContentScore = beach ? 80 : 0;

    const overall = Math.round(
      (photoScore + descriptionScore + amenitiesScore + roomScore + mappingScore + beachContentScore) /
        6,
    );

    await this.prisma.hotelQualityScore.upsert({
      where: { masterHotelId },
      create: {
        masterHotelId,
        overallScore: overall,
        photoScore,
        descriptionScore,
        amenitiesScore,
        roomCompletenessScore: roomScore,
        mappingConfidenceScore: mappingScore,
        beachContentScore,
        scoreBreakdown: {
          photoScore,
          descriptionScore,
          amenitiesScore,
          roomScore,
          mappingScore,
          beachContentScore,
        },
      },
      update: {
        overallScore: overall,
        photoScore,
        descriptionScore,
        amenitiesScore,
        roomCompletenessScore: roomScore,
        mappingConfidenceScore: mappingScore,
        beachContentScore,
        calculatedAt: new Date(),
      },
    });
  }
}
