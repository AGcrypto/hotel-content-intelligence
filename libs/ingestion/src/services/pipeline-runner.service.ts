import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ContentProvider } from '@prisma/client';
import { isMockDataMode, StructuredLogger } from '@hotelier/common';
import { PrismaService } from '@hotelier/database';
import { EnrichmentOrchestratorService, HotelTaxonomyService } from '@hotelier/enrichment';
import { HotelSearchIndexerService } from '@hotelier/search';
import { IngestionOrchestratorService } from './ingestion-orchestrator.service';
import { MasterHotelFactoryService } from './master-hotel-factory.service';

export interface PipelineRunResult {
  ingestion: {
    processed: number;
    created: number;
    updated: number;
    skipped: number;
    failed: number;
  };
  mapping: {
    processed: number;
    autoMapped: number;
    manualReview: number;
    created: number;
    errors: string[];
  };
  enrichment: {
    enriched: number;
    errors: string[];
  };
  mockMode: boolean;
  durationMs: number;
}

/**
 * Runs ingest → map → enrich synchronously (dev / bootstrap without all workers).
 */
@Injectable()
export class PipelineRunnerService {
  private readonly logger = new StructuredLogger({ service: 'pipeline-runner' });

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly ingestion: IngestionOrchestratorService,
    private readonly masterHotelFactory: MasterHotelFactoryService,
    private readonly enrichment: EnrichmentOrchestratorService,
    private readonly taxonomy: HotelTaxonomyService,
    private readonly searchIndexer: HotelSearchIndexerService,
  ) {}

  async runFullPipeline(options?: {
    provider?: ContentProvider;
    countryCodes?: string[];
  }): Promise<PipelineRunResult> {
    const start = Date.now();
    const provider = options?.provider ?? ContentProvider.SLETAT;

    const thresholds = {
      autoMap: this.config.get<number>('MAPPING_AUTO_THRESHOLD', 90),
      manualReview: this.config.get<number>('MAPPING_REVIEW_THRESHOLD', 70),
      reject: this.config.get<number>('MAPPING_REJECT_THRESHOLD', 40),
      geoRadiusMeters: this.config.get<number>('GEO_MATCH_RADIUS_METERS', 500),
    };

    this.logger.info('Pipeline started', { provider, mockMode: isMockDataMode(this.config) });

    const ingestionResult = await this.ingestion.runIncrementalSync(provider, {
      countryCodes: options?.countryCodes,
    });

    const unmapped = await this.prisma.supplierHotel.findMany({
      where: { mappingStatus: 'UNMAPPED', isDeleted: false },
    });

    const mappingStats = {
      processed: 0,
      autoMapped: 0,
      manualReview: 0,
      created: 0,
      errors: [] as string[],
    };

    const masterIdsToEnrich = new Set<string>();

    for (const hotel of unmapped) {
      mappingStats.processed++;
      try {
        const result = await this.masterHotelFactory.processSupplierHotel(hotel.id, thresholds);
        if (result.action === 'AUTO_MAP') mappingStats.autoMapped++;
        if (result.action === 'MANUAL_REVIEW') mappingStats.manualReview++;
        if (result.action === 'CREATE_NEW') mappingStats.created++;
        if (result.masterHotelId && result.action !== 'MANUAL_REVIEW') {
          masterIdsToEnrich.add(result.masterHotelId);
        }
      } catch (err) {
        mappingStats.errors.push(
          `${hotel.id}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    const enrichmentStats = { enriched: 0, errors: [] as string[] };

    for (const masterId of masterIdsToEnrich) {
      try {
        await this.enrichment.enrichMasterHotel(masterId);
        await this.taxonomy.applyTagsFromContent(masterId);
        try {
          await this.searchIndexer.indexMasterHotel(masterId);
        } catch {
          /* OpenSearch optional in dev */
        }
        enrichmentStats.enriched++;
      } catch (err) {
        enrichmentStats.errors.push(
          `${masterId}: ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    const durationMs = Date.now() - start;
    this.logger.info('Pipeline completed', { durationMs, ...mappingStats });

    return {
      ingestion: {
        processed: ingestionResult.processed,
        created: ingestionResult.created,
        updated: ingestionResult.updated,
        skipped: ingestionResult.skipped,
        failed: ingestionResult.failed,
      },
      mapping: mappingStats,
      enrichment: enrichmentStats,
      mockMode: isMockDataMode(this.config),
      durationMs,
    };
  }
}
