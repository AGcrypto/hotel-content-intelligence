import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PhotoCategory, ContentProvider } from '@prisma/client';
import { QUEUE_NAMES, StructuredLogger } from '@hotelier/common';
import { PhotoPipelineService } from '@hotelier/media';

@Processor(QUEUE_NAMES.MEDIA_PROCESSING)
export class MediaProcessor extends WorkerHost {
  private readonly logger = new StructuredLogger({ service: 'hotel-media-worker' });

  constructor(private readonly photoPipeline: PhotoPipelineService) {
    super();
  }

  async process(job: Job): Promise<unknown> {
    const data = job.data as {
      masterHotelId: string;
      imageUrl: string;
      category: PhotoCategory;
      source: ContentProvider;
      sourcePriority: number;
      sourceReliability: number;
    };

    const response = await fetch(data.imageUrl, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw new Error(`Failed to fetch image: ${data.imageUrl}`);
    const buffer = Buffer.from(await response.arrayBuffer());

    const result = await this.photoPipeline.processPhoto({
      masterHotelId: data.masterHotelId,
      imageBuffer: buffer,
      category: data.category,
      source: data.source,
      sourcePriority: data.sourcePriority,
      sourceReliability: data.sourceReliability,
      originalUrl: data.imageUrl,
    });

    this.logger.info('Photo processed', { ...result, masterHotelId: data.masterHotelId });
    return result;
  }
}
