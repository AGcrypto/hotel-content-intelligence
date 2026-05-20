import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { validateEnv, QUEUE_NAMES, createBullConfig } from '@hotelier/common';
import { DatabaseModule } from '@hotelier/database';
import { MediaModule } from '@hotelier/media';
import { MediaProcessor } from './processors/media.processor';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: createBullConfig,
    }),
    BullModule.registerQueue({ name: QUEUE_NAMES.MEDIA_PROCESSING }),
    DatabaseModule,
    MediaModule,
  ],
  providers: [MediaProcessor],
})
export class MediaWorkerModule {}
