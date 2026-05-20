import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@hotelier/database';

@ApiTags('hotels')
@Controller('api/v1/hotels')
export class HotelsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'List master hotels with resort filters' })
  async list(
    @Query('countryCode') countryCode?: string,
    @Query('cityName') cityName?: string,
    @Query('beachfront') beachfront?: string,
    @Query('privateBeach') privateBeach?: string,
    @Query('adultsOnly') adultsOnly?: string,
    @Query('waterpark') waterpark?: string,
    @Query('ultraAllInclusive') ultraAllInclusive?: string,
    @Query('overwaterVillas') overwaterVillas?: string,
    @Query('tag') tag?: string,
    @Query('minQualityScore') minQualityScore?: string,
    @Query('limit') limit = 20,
    @Query('offset') offset = 0,
  ) {
    const where: Prisma.MasterHotelWhereInput = {
      isActive: true,
      deletedAt: null,
      ...(countryCode ? { geoData: { countryCode } } : {}),
      ...(cityName ? { geoData: { cityName: { contains: cityName, mode: 'insensitive' } } } : {}),
      ...(beachfront === 'true' ? { isBeachfront: true } : {}),
      ...(privateBeach === 'true' ? { hasPrivateBeach: true } : {}),
      ...(adultsOnly === 'true' ? { isAdultsOnly: true } : {}),
      ...(waterpark === 'true' ? { hasWaterpark: true } : {}),
      ...(ultraAllInclusive === 'true' ? { isUltraAllInclusive: true } : {}),
      ...(overwaterVillas === 'true' ? { hasOverwaterVillas: true } : {}),
      ...(tag ? { tags: { some: { tagCode: tag } } } : {}),
      ...(minQualityScore
        ? { qualityScore: { overallScore: { gte: Number(minQualityScore) } } }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.masterHotel.findMany({
        where,
        include: {
          geoData: true,
          qualityScore: true,
          tags: true,
          beachInfo: true,
          _count: { select: { photos: true, supplierMappings: true } },
        },
        take: Number(limit),
        skip: Number(offset),
        orderBy: { qualityScore: { overallScore: 'desc' } },
      }),
      this.prisma.masterHotel.count({ where }),
    ]);

    return { total, limit: Number(limit), offset: Number(offset), items };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get master hotel with canonical content' })
  async getById(@Param('id') id: string) {
    return this.prisma.masterHotel.findUnique({
      where: { id },
      include: {
        geoData: true,
        descriptions: true,
        amenities: true,
        photos: { where: { isDuplicate: false }, orderBy: { sortOrder: 'asc' }, take: 50 },
        qualityScore: true,
        beachInfo: true,
        resortInfra: true,
        resortGeo: true,
        tags: true,
        supplierMappings: { include: { supplierHotel: true } },
        fieldAttributions: true,
      },
    });
  }
}
