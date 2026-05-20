import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { ContentProvider } from '@prisma/client';
import { QUEUE_NAMES, JOB_NAMES, StructuredLogger } from '@hotelier/common';
import { IngestionOrchestratorService, ReprocessingService } from '@hotelier/ingestion';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Processor(QUEUE_NAMES.INGESTION)
export class IngestionProcessor extends WorkerHost {
  private readonly logger = new StructuredLogger({ service: 'hotel-content-worker' });

  constructor(
    private readonly ingestionOrchestrator: IngestionOrchestratorService,
    private readonly reprocessing: ReprocessingService,
    @InjectQueue(QUEUE_NAMES.MAPPING) private readonly mappingQueue: Queue,
  ) {
    super();
  }

  async process(job: Job): Promise<unknown> {
    this.logger.info('Processing job', { jobId: job.id, name: job.name });

    switch (job.name) {
      case JOB_NAMES.INGEST_PROVIDER_BATCH: {
        const { provider, countryCodes, batchSize } = job.data as {
          provider: ContentProvider;
          countryCodes?: string[];
          batchSize?: number;
        };
        const result = await this.ingestionOrchestrator.runIncrementalSync(provider, {
          countryCodes,
          batchSize,
        });

        await this.mappingQueue.add(JOB_NAMES.MATCH_SUPPLIER_HOTEL, {
          trigger: 'post-ingestion',
        });

        return result;
      }
      case JOB_NAMES.REPROCESS_HOTEL: {
        const data = job.data as { supplierHotelId?: string; masterHotelId?: string };
        if (data.supplierHotelId) {
          return this.reprocessing.reprocessSupplierHotel(data.supplierHotelId);
        }
        if (data.masterHotelId) {
          return this.reprocessing.reprocessMasterHotel(data.masterHotelId);
        }
        throw new Error('REPROCESS_HOTEL requires supplierHotelId or masterHotelId');
      }
      default:
        throw new Error(`Unknown job: ${job.name}`);
    }
  }
}
