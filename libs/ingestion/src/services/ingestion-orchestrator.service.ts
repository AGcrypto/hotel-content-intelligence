import { Injectable } from '@nestjs/common';
import { ContentProvider, SyncType } from '@prisma/client';
import { IngestionBatchResult, StructuredLogger } from '@hotelier/common';
import { PrismaService } from '@hotelier/database';
import { ProviderRegistryService } from '@hotelier/providers';
import { RawPayloadRepository } from '@hotelier/database';
import { NormalizationPipelineService } from './normalization-pipeline.service';
import { DomainEventPublisherService, DOMAIN_EVENTS } from '@hotelier/events';

@Injectable()
export class IngestionOrchestratorService {
  private readonly logger = new StructuredLogger({
    service: 'ingestion-orchestrator',
  });

  constructor(
    private readonly prisma: PrismaService,
    private readonly providerRegistry: ProviderRegistryService,
    private readonly rawPayloadRepo: RawPayloadRepository,
    private readonly normalizationPipeline: NormalizationPipelineService,
    private readonly events: DomainEventPublisherService,
  ) {}

  /**
   * Incremental sync — never full refresh.
   * Stores immutable raw payload before normalization.
   */
  async runIncrementalSync(
    provider: ContentProvider,
    options?: { countryCodes?: string[]; batchSize?: number },
  ): Promise<IngestionBatchResult> {
    const adapter = this.providerRegistry.get(provider);
    const batchSize = options?.batchSize ?? 100;

    const checkpoint = await this.prisma.providerSyncCheckpoint.create({
      data: {
        provider,
        syncType: SyncType.INCREMENTAL,
        status: 'IN_PROGRESS',
      },
    });

    const result: IngestionBatchResult = {
      provider,
      processed: 0,
      created: 0,
      updated: 0,
      skipped: 0,
      failed: 0,
      errors: [],
    };

    let cursor: string | undefined;
    let hasMore = true;

    while (hasMore) {
      const page = await adapter.fetchIncrementalBatch({
        cursor,
        since: checkpoint.lastSyncAt ?? undefined,
        limit: batchSize,
        countryCodes: options?.countryCodes,
      });

      for (const hotel of page.hotels) {
        result.processed++;
        try {
          await this.rawPayloadRepo.storeImmutable({
            provider,
            externalHotelId: hotel.externalId,
            rawJson: hotel,
            providerMetadata: { syncVersion: page.syncVersion },
          });

          const pipelineResult = await this.normalizationPipeline.process(
            provider,
            hotel,
          );

          if (pipelineResult.skipped) {
            result.skipped++;
          } else {
            if (pipelineResult.created) result.created++;
            else result.updated++;

            await this.events.publish({
              type: DOMAIN_EVENTS.SUPPLIER_HOTEL_INGESTED,
              aggregateId: pipelineResult.supplierHotelId,
              payload: { provider, externalId: hotel.externalId },
              timestamp: new Date(),
            });
          }
        } catch (err) {
          result.failed++;
          result.errors.push({
            externalId: hotel.externalId,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }

      cursor = page.nextCursor;
      hasMore = page.hasMore;
      if (!hasMore) break;
    }

    await this.prisma.providerSyncCheckpoint.update({
      where: { id: checkpoint.id },
      data: {
        status: result.failed > 0 ? 'PARTIAL' : 'COMPLETED',
        lastSyncAt: new Date(),
        hotelsProcessed: result.processed,
        hotelsCreated: result.created,
        hotelsUpdated: result.updated,
        hotelsSkipped: result.skipped,
        hotelsFailed: result.failed,
        statistics: result as unknown as object,
      },
    });

    this.logger.info('Incremental sync completed', { ...result });
    return result;
  }
}
