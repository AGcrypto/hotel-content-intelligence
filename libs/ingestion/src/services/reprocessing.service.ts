import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MappingStatus } from '@prisma/client';
import { RawSupplierHotelPayload, StructuredLogger } from '@hotelier/common';
import { PrismaService } from '@hotelier/database';
import { EnrichmentOrchestratorService } from '@hotelier/enrichment';
import { HotelSearchIndexerService } from '@hotelier/search';
import { DomainEventPublisherService, DOMAIN_EVENTS } from '@hotelier/events';
import { NormalizationPipelineService } from './normalization-pipeline.service';
import { MasterHotelFactoryService } from './master-hotel-factory.service';
import { HotelTaxonomyService } from '@hotelier/enrichment';

export interface ReprocessSupplierResult {
  supplierHotelId: string;
  action: string;
  masterHotelId?: string;
}

export interface ReprocessMasterResult {
  masterHotelId: string;
  enriched: boolean;
  indexed: boolean;
  tagsApplied: number;
}

@Injectable()
export class ReprocessingService {
  private readonly logger = new StructuredLogger({ service: 'reprocessing' });

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly normalizationPipeline: NormalizationPipelineService,
    private readonly masterHotelFactory: MasterHotelFactoryService,
    private readonly enrichment: EnrichmentOrchestratorService,
    private readonly searchIndexer: HotelSearchIndexerService,
    private readonly taxonomy: HotelTaxonomyService,
    private readonly events: DomainEventPublisherService,
  ) {}

  async reprocessSupplierHotel(supplierHotelId: string): Promise<ReprocessSupplierResult> {
    const supplier = await this.prisma.supplierHotel.findUniqueOrThrow({
      where: { id: supplierHotelId },
    });

    const raw = await this.prisma.supplierRawPayload.findFirst({
      where: {
        provider: supplier.provider,
        externalHotelId: supplier.externalId,
      },
      orderBy: { payloadVersion: 'desc' },
    });

    if (!raw) {
      throw new Error(`No raw payload for supplier hotel ${supplierHotelId}`);
    }

    const payload = raw.rawJson as unknown as RawSupplierHotelPayload;
    await this.normalizationPipeline.process(supplier.provider, payload);

    await this.prisma.hotelSupplierMapping.deleteMany({ where: { supplierHotelId } });
    await this.prisma.supplierHotel.update({
      where: { id: supplierHotelId },
      data: { mappingStatus: MappingStatus.UNMAPPED },
    });

    const thresholds = this.getThresholds();
    const result = await this.masterHotelFactory.processSupplierHotel(supplierHotelId, thresholds);

    if (result.masterHotelId) {
      await this.reprocessMasterHotel(result.masterHotelId);
    }

    await this.events.publish({
      type: DOMAIN_EVENTS.HOTEL_REPROCESS_REQUESTED,
      aggregateId: supplierHotelId,
      payload: { scope: 'supplier', result },
      timestamp: new Date(),
    });

    this.logger.info('Supplier hotel reprocessed', { supplierHotelId, result });
    return { supplierHotelId, ...result };
  }

  async reprocessMasterHotel(masterHotelId: string): Promise<ReprocessMasterResult> {
    await this.enrichment.enrichMasterHotel(masterHotelId);
    const tagsApplied = await this.taxonomy.applyTagsFromContent(masterHotelId);

    let indexed = false;
    try {
      await this.searchIndexer.indexMasterHotel(masterHotelId);
      indexed = true;
    } catch (err) {
      this.logger.warn('Search index skipped during reprocess', {
        masterHotelId,
        error: err instanceof Error ? err.message : String(err),
      });
    }

    await this.events.publish({
      type: DOMAIN_EVENTS.HOTEL_REPROCESS_REQUESTED,
      aggregateId: masterHotelId,
      payload: { scope: 'master', tagsApplied, indexed },
      timestamp: new Date(),
    });

    return { masterHotelId, enriched: true, indexed, tagsApplied };
  }

  private getThresholds() {
    return {
      autoMap: this.config.get<number>('MAPPING_AUTO_THRESHOLD', 90),
      manualReview: this.config.get<number>('MAPPING_REVIEW_THRESHOLD', 70),
      reject: this.config.get<number>('MAPPING_REJECT_THRESHOLD', 40),
      geoRadiusMeters: this.config.get<number>('GEO_MATCH_RADIUS_METERS', 500),
    };
  }
}
