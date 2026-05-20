import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { validateEnv } from '@hotelier/common';
import { DatabaseModule } from '@hotelier/database';
import { IngestionModule } from '@hotelier/ingestion';
import { SearchModule } from '@hotelier/search';
import { ProvidersModule } from '@hotelier/providers';
import { IngestionController } from './controllers/ingestion.controller';
import { MappingReviewController } from './controllers/mapping-review.controller';
import { HotelsController } from './controllers/hotels.controller';
import { SearchController } from './controllers/search.controller';
import { HealthController } from './controllers/health.controller';
import { PipelineController } from './controllers/pipeline.controller';
import { AdminController } from './controllers/admin.controller';
import { PlatformHealthService } from './services/platform-health.service';
import { AdminStatsService } from './services/admin-stats.service';
import { createBullConfig } from '@hotelier/common';
import { ConfigService } from '@nestjs/config';
import { QUEUE_NAMES } from '@hotelier/common';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: createBullConfig,
    }),
    BullModule.registerQueue(
      { name: QUEUE_NAMES.INGESTION },
      { name: QUEUE_NAMES.MAPPING },
      { name: QUEUE_NAMES.ENRICHMENT },
      { name: QUEUE_NAMES.MEDIA_PROCESSING },
      { name: QUEUE_NAMES.SEARCH_INDEX },
    ),
    DatabaseModule,
    ProvidersModule,
    IngestionModule,
    SearchModule,
  ],
  controllers: [
    HealthController,
    PipelineController,
    AdminController,
    IngestionController,
    MappingReviewController,
    HotelsController,
    SearchController,
  ],
  providers: [PlatformHealthService, AdminStatsService],
})
export class AppModule {}
