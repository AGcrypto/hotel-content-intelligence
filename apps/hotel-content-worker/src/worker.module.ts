import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { validateEnv, QUEUE_NAMES, createBullConfig } from '@hotelier/common';
import { DatabaseModule } from '@hotelier/database';
import { IngestionModule } from '@hotelier/ingestion';
import { IngestionProcessor } from './processors/ingestion.processor';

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
    ),
    DatabaseModule,
    IngestionModule,
  ],
  providers: [IngestionProcessor],
})
export class WorkerModule {}
