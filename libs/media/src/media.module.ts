import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from '@hotelier/database';
import { PerceptualHashService } from './services/perceptual-hash.service';
import { ImageQualityScorerService } from './services/image-quality-scorer.service';
import { PhotoDeduplicationService } from './services/photo-deduplication.service';
import { ObjectStorageService } from './services/object-storage.service';
import { PhotoPipelineService } from './services/photo-pipeline.service';

@Module({
  imports: [ConfigModule, DatabaseModule],
  providers: [
    PerceptualHashService,
    ImageQualityScorerService,
    PhotoDeduplicationService,
    ObjectStorageService,
    PhotoPipelineService,
  ],
  exports: [PhotoPipelineService, PerceptualHashService, ImageQualityScorerService],
})
export class MediaModule {}
