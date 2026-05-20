import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { QUEUE_NAMES, JOB_NAMES, StructuredLogger } from '@hotelier/common';
import { HotelSearchIndexerService } from '@hotelier/search';

@Processor(QUEUE_NAMES.SEARCH_INDEX)
export class SearchIndexProcessor extends WorkerHost {
  private readonly logger = new StructuredLogger({ service: 'hotel-search-indexer' });

  constructor(private readonly indexer: HotelSearchIndexerService) {
    super();
  }

  async process(job: Job): Promise<unknown> {
    if (job.name !== JOB_NAMES.INDEX_MASTER_HOTEL) {
      throw new Error(`Unknown job: ${job.name}`);
    }

    const { masterHotelId } = job.data as { masterHotelId: string };
    await this.indexer.indexMasterHotel(masterHotelId);
    this.logger.info('Indexed hotel', { masterHotelId });
    return { indexed: true, masterHotelId };
  }
}
