import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ContentProvider } from '@prisma/client';
import { PipelineRunnerService, ReprocessingService } from '@hotelier/ingestion';
import { ProviderRegistryService } from '@hotelier/providers';
import { isMockDataMode } from '@hotelier/common';
import { ConfigService } from '@nestjs/config';
import { RunPipelineDto } from '../dto/run-pipeline.dto';

@ApiTags('pipeline')
@Controller('api/v1/pipeline')
export class PipelineController {
  constructor(
    private readonly pipelineRunner: PipelineRunnerService,
    private readonly reprocessing: ReprocessingService,
    private readonly providerRegistry: ProviderRegistryService,
    private readonly config: ConfigService,
  ) {}

  @Get('status')
  @ApiOperation({ summary: 'Pipeline mode and registered providers' })
  status() {
    return {
      mockMode: isMockDataMode(this.config),
      providers: this.providerRegistry.list(),
      message: isMockDataMode(this.config)
        ? 'Using built-in premium resort fixtures — no API keys'
        : 'Live provider mode',
    };
  }

  @Post('run')
  @ApiOperation({
    summary: 'Run full pipeline synchronously (ingest → map → enrich)',
    description: 'Dev/bootstrap endpoint — does not require workers. Requires Postgres.',
  })
  async run(@Body() dto: RunPipelineDto) {
    return this.pipelineRunner.runFullPipeline({
      provider: dto.provider ?? ContentProvider.SLETAT,
      countryCodes: dto.countryCodes,
    });
  }

  @Post('reprocess/master/:masterHotelId')
  @ApiOperation({ summary: 'Re-enrich and re-index a master hotel (sync)' })
  reprocessMaster(@Param('masterHotelId') masterHotelId: string) {
    return this.reprocessing.reprocessMasterHotel(masterHotelId);
  }

  @Post('reprocess/supplier/:supplierHotelId')
  @ApiOperation({ summary: 'Re-ingest, re-map, re-enrich a supplier hotel (sync)' })
  reprocessSupplier(@Param('supplierHotelId') supplierHotelId: string) {
    return this.reprocessing.reprocessSupplierHotel(supplierHotelId);
  }
}
