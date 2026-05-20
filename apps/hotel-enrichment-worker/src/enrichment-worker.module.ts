import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { validateEnv, QUEUE_NAMES, createBullConfig } from '@hotelier/common';
import { DatabaseModule } from '@hotelier/database';
import { EnrichmentModule } from '@hotelier/enrichment';
import { EnrichmentProcessor } from './processors/enrichment.processor';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: createBullConfig,
    }),
    BullModule.registerQueue(
      { name: QUEUE_NAMES.ENRICHMENT },
      { name: QUEUE_NAMES.SEARCH_INDEX },
    ),
    DatabaseModule,
    EnrichmentModule,
  ],
  providers: [EnrichmentProcessor],
})
export class EnrichmentWorkerModule {}
