import { Injectable } from '@nestjs/common';
import { MappingStatus, MatchLevel, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service';
import { ScoringBreakdown } from '@hotelier/common';

@Injectable()
export class MappingRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createMapping(input: {
    masterHotelId: string;
    supplierHotelId: string;
    confidenceScore: number;
    matchLevel: MatchLevel;
    scoringBreakdown: ScoringBreakdown;
    mappingStatus: MappingStatus;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const mapping = await tx.hotelSupplierMapping.create({
        data: {
          masterHotelId: input.masterHotelId,
          supplierHotelId: input.supplierHotelId,
          confidenceScore: input.confidenceScore,
          matchLevel: input.matchLevel,
          scoringBreakdown: input.scoringBreakdown as unknown as Prisma.InputJsonValue,
          mappingStatus: input.mappingStatus,
        },
      });

      await tx.supplierHotel.update({
        where: { id: input.supplierHotelId },
        data: { mappingStatus: input.mappingStatus },
      });

      return mapping;
    });
  }

  async createReviewQueueItem(input: {
    supplierHotelId: string;
    candidateMasterId?: string;
    confidenceScore: number;
    scoringBreakdown: ScoringBreakdown;
    matchLevel: MatchLevel;
  }) {
    return this.prisma.hotelMappingReview.create({
      data: {
        supplierHotelId: input.supplierHotelId,
        candidateMasterId: input.candidateMasterId,
        confidenceScore: input.confidenceScore,
        scoringBreakdown: input.scoringBreakdown as unknown as Prisma.InputJsonValue,
        matchLevel: input.matchLevel,
        status: 'pending',
      },
    });
  }

  async approveReview(
    reviewId: string,
    masterHotelId: string,
    reviewedBy: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const review = await tx.hotelMappingReview.update({
        where: { id: reviewId },
        data: {
          action: 'APPROVE',
          status: 'approved',
          masterHotelId,
          reviewedBy,
          reviewedAt: new Date(),
        },
      });

      await tx.hotelSupplierMapping.upsert({
        where: { supplierHotelId: review.supplierHotelId },
        create: {
          masterHotelId,
          supplierHotelId: review.supplierHotelId,
          confidenceScore: review.confidenceScore,
          matchLevel: review.matchLevel,
          scoringBreakdown: review.scoringBreakdown as Prisma.InputJsonValue,
          mappingStatus: MappingStatus.MANUALLY_APPROVED,
          reviewedBy,
          reviewedAt: new Date(),
        },
        update: {
          masterHotelId,
          mappingStatus: MappingStatus.MANUALLY_APPROVED,
          reviewedBy,
          reviewedAt: new Date(),
        },
      });

      return review;
    });
  }
}
