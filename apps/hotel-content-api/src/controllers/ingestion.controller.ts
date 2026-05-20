import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { ContentProvider } from '@prisma/client';
import { QUEUE_NAMES, JOB_NAMES } from '@hotelier/common';
import { TriggerIngestionDto } from '../dto/trigger-ingestion.dto';

@ApiTags('ingestion')
@Controller('api/v1/ingestion')
export class IngestionController {
  constructor(
    @InjectQueue(QUEUE_NAMES.INGESTION) private readonly ingestionQueue: Queue,
  ) {}

  @Post('sync')
  @ApiOperation({ summary: 'Trigger incremental provider sync (async)' })
  async triggerSync(@Body() dto: TriggerIngestionDto) {
    const job = await this.ingestionQueue.add(JOB_NAMES.INGEST_PROVIDER_BATCH, {
      provider: dto.provider ?? ContentProvider.SLETAT,
      countryCodes: dto.countryCodes,
      batchSize: dto.batchSize,
    });
    return { jobId: job.id, status: 'queued' };
  }

  @Post('reprocess')
  @ApiOperation({ summary: 'Reprocess specific supplier hotel' })
  async reprocess(@Body() body: { supplierHotelId: string }) {
    const job = await this.ingestionQueue.add(JOB_NAMES.REPROCESS_HOTEL, body);
    return { jobId: job.id, status: 'queued' };
  }
}
