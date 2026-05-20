import { Injectable } from '@nestjs/common';
import { PrismaService } from '@hotelier/database';
import { PerceptualHashService } from './perceptual-hash.service';

@Injectable()
export class PhotoDeduplicationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly perceptualHash: PerceptualHashService,
  ) {}

  async findDuplicate(
    masterHotelId: string,
    perceptualHash: string,
    contentHash: string,
  ): Promise<string | null> {
    const exactMatch = await this.prisma.hotelPhoto.findFirst({
      where: { masterHotelId, contentHash, isDuplicate: false },
    });
    if (exactMatch) return exactMatch.id;

    const candidates = await this.prisma.hotelPhoto.findMany({
      where: {
        masterHotelId,
        perceptualHash: { not: null },
        isDuplicate: false,
      },
      select: { id: true, perceptualHash: true },
    });

    for (const candidate of candidates) {
      if (
        candidate.perceptualHash &&
        this.perceptualHash.isDuplicate(perceptualHash, candidate.perceptualHash)
      ) {
        return candidate.id;
      }
    }

    return null;
  }

  async markAsDuplicate(photoId: string, duplicateOfId: string): Promise<void> {
    await this.prisma.hotelPhoto.update({
      where: { id: photoId },
      data: { isDuplicate: true, duplicateOfId },
    });
  }
}
