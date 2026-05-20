import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PrismaService, MappingRepository, MasterHotelRepository } from '@hotelier/database';
import {
  ApproveMappingDto,
  RejectMappingDto,
  MergeHotelsDto,
  SplitHotelDto,
} from '../dto/mapping-review.dto';

@ApiTags('mapping')
@Controller('api/v1/mapping/reviews')
export class MappingReviewController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mappingRepo: MappingRepository,
    private readonly masterHotelRepo: MasterHotelRepository,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List pending mapping reviews' })
  async listPending(@Query('status') status = 'pending', @Query('limit') limit = 50) {
    return this.prisma.hotelMappingReview.findMany({
      where: { status },
      take: Number(limit),
      orderBy: { createdAt: 'asc' },
    });
  }

  @Post(':reviewId/approve')
  @ApiOperation({ summary: 'Approve mapping — link supplier to master hotel' })
  async approve(@Param('reviewId') reviewId: string, @Body() dto: ApproveMappingDto) {
    return this.mappingRepo.approveReview(reviewId, dto.masterHotelId, dto.reviewedBy);
  }

  @Post(':reviewId/reject')
  @ApiOperation({ summary: 'Reject mapping candidate' })
  async reject(@Param('reviewId') reviewId: string, @Body() dto: RejectMappingDto) {
    return this.prisma.hotelMappingReview.update({
      where: { id: reviewId },
      data: {
        action: 'REJECT',
        status: 'rejected',
        reviewedBy: dto.reviewedBy,
        reviewerNotes: dto.notes,
        reviewedAt: new Date(),
      },
    });
  }

  @Post('merge')
  @ApiOperation({ summary: 'Merge multiple master hotels into one canonical entity' })
  async merge(@Body() dto: MergeHotelsDto) {
    const target = await this.masterHotelRepo.mergeHotels(
      dto.targetMasterHotelId,
      dto.sourceMasterHotelIds,
    );
    return { masterHotelId: target.id, status: 'merged' };
  }

  @Post('split')
  @ApiOperation({ summary: 'Split supplier mappings into a new master hotel' })
  async split(@Body() dto: SplitHotelDto) {
    const result = await this.masterHotelRepo.splitHotel(
      dto.sourceMasterHotelId,
      dto.supplierHotelIds,
      dto.newCanonicalName,
      dto.newNormalizedName,
    );
    await this.prisma.hotelMappingReview.create({
      data: {
        supplierHotelId: dto.supplierHotelIds[0],
        masterHotelId: result.newMasterHotelId,
        candidateMasterId: dto.sourceMasterHotelId,
        confidenceScore: 100,
        scoringBreakdown: { action: 'SPLIT', reviewedBy: dto.reviewedBy },
        matchLevel: 'MANUAL',
        action: 'SPLIT',
        status: 'approved',
        reviewedBy: dto.reviewedBy,
        reviewedAt: new Date(),
      },
    });
    return { ...result, status: 'split' };
  }
}
