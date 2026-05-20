import { Module } from '@nestjs/common';
import { DatabaseModule } from '@hotelier/database';
import { ProvidersModule } from '@hotelier/providers';
import { NormalizationModule } from '@hotelier/normalization';
import { MatchingModule } from '@hotelier/matching';
import { GeoModule } from '@hotelier/geo';
import { EventsModule } from '@hotelier/events';
import { EnrichmentModule } from '@hotelier/enrichment';
import { SearchModule } from '@hotelier/search';
import { IngestionOrchestratorService } from './services/ingestion-orchestrator.service';
import { NormalizationPipelineService } from './services/normalization-pipeline.service';
import { MasterHotelFactoryService } from './services/master-hotel-factory.service';
import { PipelineRunnerService } from './services/pipeline-runner.service';
import { ReprocessingService } from './services/reprocessing.service';

@Module({
  imports: [
    DatabaseModule,
    ProvidersModule,
    NormalizationModule,
    MatchingModule,
    GeoModule,
    EventsModule,
    EnrichmentModule,
    SearchModule,
  ],
  providers: [
    IngestionOrchestratorService,
    NormalizationPipelineService,
    MasterHotelFactoryService,
    PipelineRunnerService,
    ReprocessingService,
  ],
  exports: [
    IngestionOrchestratorService,
    NormalizationPipelineService,
    MasterHotelFactoryService,
    PipelineRunnerService,
    ReprocessingService,
  ],
})
export class IngestionModule {}
