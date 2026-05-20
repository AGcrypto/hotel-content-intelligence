import { Injectable } from '@nestjs/common';
import { PrismaService } from '@hotelier/database';

@Injectable()
export class AdminStatsService {
  constructor(private readonly prisma: PrismaService) {}

  async getPlatformStats() {
    const [
      masterHotels,
      supplierHotels,
      mappings,
      pendingReviews,
      photos,
      avgQuality,
      syncCheckpoints,
      byCountry,
    ] = await Promise.all([
      this.prisma.masterHotel.count({ where: { deletedAt: null, isActive: true } }),
      this.prisma.supplierHotel.count({ where: { isDeleted: false } }),
      this.prisma.hotelSupplierMapping.count(),
      this.prisma.hotelMappingReview.count({ where: { status: 'pending' } }),
      this.prisma.hotelPhoto.count({ where: { isDuplicate: false } }),
      this.prisma.hotelQualityScore.aggregate({ _avg: { overallScore: true } }),
      this.prisma.providerSyncCheckpoint.findMany({
        take: 10,
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.hotelGeoData.groupBy({
        by: ['countryCode'],
        _count: { countryCode: true },
        orderBy: { _count: { countryCode: 'desc' } },
        take: 15,
      }),
    ]);

    const baseWhere = { deletedAt: null, isActive: true };
    const [beachfront, privateBeach, waterpark, overwaterVillas, adultsOnly] =
      await Promise.all([
        this.prisma.masterHotel.count({ where: { ...baseWhere, isBeachfront: true } }),
        this.prisma.masterHotel.count({ where: { ...baseWhere, hasPrivateBeach: true } }),
        this.prisma.masterHotel.count({ where: { ...baseWhere, hasWaterpark: true } }),
        this.prisma.masterHotel.count({ where: { ...baseWhere, hasOverwaterVillas: true } }),
        this.prisma.masterHotel.count({ where: { ...baseWhere, isAdultsOnly: true } }),
      ]);

    return {
      inventory: {
        masterHotels,
        supplierHotels,
        mappings,
        photos,
        pendingReviews,
      },
      quality: {
        averageScore: avgQuality._avg.overallScore
          ? Number(avgQuality._avg.overallScore)
          : null,
      },
      resortCatalog: {
        beachfront,
        privateBeach,
        waterpark,
        overwaterVillas,
        adultsOnly,
      },
      hotelsByCountry: byCountry.map((c) => ({
        countryCode: c.countryCode,
        count: c._count.countryCode,
      })),
      recentSyncs: syncCheckpoints,
    };
  }
}
