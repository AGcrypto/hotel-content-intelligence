import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { QUEUE_NAMES, JOB_NAMES, StructuredLogger } from '@hotelier/common';
import { MasterHotelFactoryService } from '@hotelier/ingestion';
import { SupplierHotelRepository } from '@hotelier/database';

@Processor(QUEUE_NAMES.MAPPING)
export class MappingProcessor extends WorkerHost {
  private readonly logger = new StructuredLogger({ service: 'hotel-mapping-worker' });

  constructor(
    private readonly masterHotelFactory: MasterHotelFactoryService,
    private readonly supplierRepo: SupplierHotelRepository,
    private readonly config: ConfigService,
    @InjectQueue(QUEUE_NAMES.ENRICHMENT) private readonly enrichmentQueue: Queue,
  ) {
    super();
  }

  async process(job: Job): Promise<unknown> {
    const thresholds = {
      autoMap: this.config.get<number>('MAPPING_AUTO_THRESHOLD', 90),
      manualReview: this.config.get<number>('MAPPING_REVIEW_THRESHOLD', 70),
      reject: this.config.get<number>('MAPPING_REJECT_THRESHOLD', 40),
      geoRadiusMeters: this.config.get<number>('GEO_MATCH_RADIUS_METERS', 500),
    };

    if (job.name === JOB_NAMES.MATCH_SUPPLIER_HOTEL && job.data.supplierHotelId) {
      return this.masterHotelFactory.processSupplierHotel(job.data.supplierHotelId, thresholds);
    }

    const unmapped = await this.supplierRepo.findUnmapped(50);
    const results = [];

    for (const hotel of unmapped) {
      const result = await this.masterHotelFactory.processSupplierHotel(hotel.id, thresholds);
      results.push(result);

      if (result.masterHotelId && result.action !== 'MANUAL_REVIEW') {
        await this.enrichmentQueue.add(JOB_NAMES.ENRICH_MASTER_HOTEL, {
          masterHotelId: result.masterHotelId,
        });
      }
    }

    this.logger.info('Mapping batch completed', { processed: results.length });
    return { processed: results.length, results };
  }
}
