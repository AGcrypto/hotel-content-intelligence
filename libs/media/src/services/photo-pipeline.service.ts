import { Injectable } from '@nestjs/common';
import { ContentProvider, PhotoCategory } from '@prisma/client';
import { PrismaService } from '@hotelier/database';
import { PerceptualHashService } from './perceptual-hash.service';
import { ImageQualityScorerService } from './image-quality-scorer.service';
import { PhotoDeduplicationService } from './photo-deduplication.service';
import { ObjectStorageService } from './object-storage.service';

export interface ProcessPhotoInput {
  masterHotelId: string;
  imageBuffer: Buffer;
  category: PhotoCategory;
  source: ContentProvider;
  sourcePriority: number;
  sourceReliability: number;
  originalUrl?: string;
  roomId?: string;
}

@Injectable()
export class PhotoPipelineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly perceptualHash: PerceptualHashService,
    private readonly qualityScorer: ImageQualityScorerService,
    private readonly deduplication: PhotoDeduplicationService,
    private readonly storage: ObjectStorageService,
  ) {}

  async processPhoto(input: ProcessPhotoInput): Promise<{ photoId: string; isDuplicate: boolean }> {
    const pHash = await this.perceptualHash.computeFromBuffer(input.imageBuffer);
    const cHash = this.perceptualHash.contentHash(input.imageBuffer);

    const duplicateOfId = await this.deduplication.findDuplicate(
      input.masterHotelId,
      pHash,
      cHash,
    );

    if (duplicateOfId) {
      const dup = await this.prisma.hotelPhoto.create({
        data: {
          masterHotelId: input.masterHotelId,
          category: input.category,
          storageKey: 'duplicate',
          perceptualHash: pHash,
          contentHash: cHash,
          isDuplicate: true,
          duplicateOfId,
          source: input.source,
          sourcePriority: input.sourcePriority,
          sourceReliability: input.sourceReliability,
        },
      });
      return { photoId: dup.id, isDuplicate: true };
    }

    const metadata = await this.extractMetadata(input.imageBuffer);
    const quality = this.qualityScorer.score({
      width: metadata.width,
      height: metadata.height,
      fileSizeBytes: input.imageBuffer.length,
      format: metadata.format,
    });

    const storageKey = this.storage.buildKey(
      input.masterHotelId,
      input.category.toLowerCase(),
      `${cHash.slice(0, 16)}.webp`,
    );
    const uploaded = await this.storage.upload(storageKey, input.imageBuffer, 'image/webp');

    const photo = await this.prisma.hotelPhoto.create({
      data: {
        masterHotelId: input.masterHotelId,
        category: input.category,
        storageKey: uploaded.storageKey,
        cdnUrl: uploaded.cdnUrl,
        width: metadata.width,
        height: metadata.height,
        aspectRatio: metadata.width / metadata.height,
        format: metadata.format,
        fileSizeBytes: input.imageBuffer.length,
        perceptualHash: pHash,
        contentHash: cHash,
        qualityScore: quality.score,
        source: input.source,
        sourcePriority: input.sourcePriority,
        sourceReliability: input.sourceReliability,
        roomId: input.roomId,
      },
    });

    await this.selectPrimaryIfNeeded(input.masterHotelId, photo.id, quality.score);

    return { photoId: photo.id, isDuplicate: false };
  }

  private async selectPrimaryIfNeeded(
    masterHotelId: string,
    photoId: string,
    qualityScore: number,
  ) {
    const current = await this.prisma.hotelPhoto.findFirst({
      where: { masterHotelId, isPrimary: true, isDuplicate: false },
    });

    if (!current || qualityScore > Number(current.qualityScore ?? 0)) {
      if (current) {
        await this.prisma.hotelPhoto.update({
          where: { id: current.id },
          data: { isPrimary: false },
        });
      }
      await this.prisma.hotelPhoto.update({
        where: { id: photoId },
        data: { isPrimary: true },
      });
    }
  }

  private async extractMetadata(buffer: Buffer): Promise<{
    width: number;
    height: number;
    format: string;
  }> {
    try {
      const sharp = await import('sharp');
      const meta = await sharp.default(buffer).metadata();
      return {
        width: meta.width ?? 1920,
        height: meta.height ?? 1080,
        format: meta.format ?? 'jpeg',
      };
    } catch {
      return { width: 1920, height: 1080, format: 'jpeg' };
    }
  }
}
