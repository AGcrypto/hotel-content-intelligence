import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { validateEnv, QUEUE_NAMES, createBullConfig } from '@hotelier/common';
import { DatabaseModule } from '@hotelier/database';
import { SearchModule } from '@hotelier/search';
import { SearchIndexProcessor } from './processors/search-index.processor';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: createBullConfig,
    }),
    BullModule.registerQueue({ name: QUEUE_NAMES.SEARCH_INDEX }),
    DatabaseModule,
    SearchModule,
  ],
  providers: [SearchIndexProcessor],
})
export class SearchIndexerModule {}
