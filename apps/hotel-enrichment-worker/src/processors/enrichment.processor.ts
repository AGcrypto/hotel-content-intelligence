import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { QUEUE_NAMES, JOB_NAMES, StructuredLogger } from '@hotelier/common';
import { EnrichmentOrchestratorService } from '@hotelier/enrichment';

@Processor(QUEUE_NAMES.ENRICHMENT)
export class EnrichmentProcessor extends WorkerHost {
  private readonly logger = new StructuredLogger({ service: 'hotel-enrichment-worker' });

  constructor(
    private readonly enrichmentOrchestrator: EnrichmentOrchestratorService,
    @InjectQueue(QUEUE_NAMES.SEARCH_INDEX) private readonly searchQueue: Queue,
  ) {
    super();
  }

  async process(job: Job): Promise<unknown> {
    const { masterHotelId } = job.data as { masterHotelId: string };
    this.logger.info('Enriching hotel', { masterHotelId, jobId: job.id });

    await this.enrichmentOrchestrator.enrichMasterHotel(masterHotelId);

    await this.searchQueue.add(JOB_NAMES.INDEX_MASTER_HOTEL, { masterHotelId });

    return { enriched: true, masterHotelId };
  }
}
