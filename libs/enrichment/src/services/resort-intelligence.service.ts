import { Injectable } from '@nestjs/common';
import {
  BeachDistanceCategory,
  BeachSurface,
  BeachType,
  ContentProvider,
  SeaEntranceType,
} from '@prisma/client';
import { PrismaService } from '@hotelier/database';

export interface BeachEnrichmentInput {
  beachType?: BeachType;
  beachDistanceCategory?: BeachDistanceCategory;
  beachSurface?: BeachSurface;
  seaEntranceType?: SeaEntranceType;
  beachAmenities?: string[];
  familyBeachSuitable?: boolean;
  snorkelingSuitable?: boolean;
  divingSuitable?: boolean;
  beachQualityScore?: number;
  nearbyBeaches?: Array<{ name: string; distanceMeters: number }>;
  lagoonInfo?: Record<string, unknown>;
  reefInfo?: Record<string, unknown>;
  source?: ContentProvider;
}

@Injectable()
export class ResortIntelligenceService {
  constructor(private readonly prisma: PrismaService) {}

  async upsertBeachInfo(masterHotelId: string, input: BeachEnrichmentInput) {
    return this.prisma.resortBeachInfo.upsert({
      where: { masterHotelId },
      create: {
        masterHotelId,
        beachType: input.beachType,
        beachDistanceCategory: input.beachDistanceCategory,
        beachSurface: input.beachSurface,
        seaEntranceType: input.seaEntranceType,
        beachAmenities: input.beachAmenities,
        familyBeachSuitable: input.familyBeachSuitable,
        snorkelingSuitable: input.snorkelingSuitable,
        divingSuitable: input.divingSuitable,
        beachQualityScore: input.beachQualityScore,
        nearbyBeaches: input.nearbyBeaches as object,
        lagoonInfo: input.lagoonInfo as object,
        reefInfo: input.reefInfo as object,
        source: input.source,
      },
      update: {
        beachType: input.beachType,
        beachDistanceCategory: input.beachDistanceCategory,
        beachSurface: input.beachSurface,
        seaEntranceType: input.seaEntranceType,
        beachAmenities: input.beachAmenities,
        familyBeachSuitable: input.familyBeachSuitable,
        snorkelingSuitable: input.snorkelingSuitable,
        divingSuitable: input.divingSuitable,
        beachQualityScore: input.beachQualityScore,
        nearbyBeaches: input.nearbyBeaches as object,
        lagoonInfo: input.lagoonInfo as object,
        reefInfo: input.reefInfo as object,
        source: input.source,
        updatedAt: new Date(),
      },
    });
  }

  async upsertResortInfrastructure(
    masterHotelId: string,
    infra: Record<string, unknown>,
    source?: ContentProvider,
  ) {
    return this.prisma.resortInfrastructure.upsert({
      where: { masterHotelId },
      create: {
        masterHotelId,
        hasWaterpark: Boolean(infra.hasWaterpark),
        hasKidsClub: Boolean(infra.hasKidsClub),
        hasFamilyInfra: Boolean(infra.hasFamilyInfra),
        hasAdultsOnlyZone: Boolean(infra.hasAdultsOnlyZone),
        hasTennis: Boolean(infra.hasTennis),
        hasGolf: Boolean(infra.hasGolf),
        hasDivingCenter: Boolean(infra.hasDivingCenter),
        hasMarinaAccess: Boolean(infra.hasMarinaAccess),
        hasPrivateVillas: Boolean(infra.hasPrivateVillas),
        hasOverwaterVillas: Boolean(infra.hasOverwaterVillas),
        spaDetails: infra.spaDetails as object,
        sportsInfra: infra.sportsInfra as object,
        allInclusiveDetails: infra.allInclusiveDetails as object,
        ultraAiDetails: infra.ultraAiDetails as object,
        source,
      },
      update: {
        hasWaterpark: Boolean(infra.hasWaterpark),
        hasKidsClub: Boolean(infra.hasKidsClub),
        hasGolf: Boolean(infra.hasGolf),
        hasOverwaterVillas: Boolean(infra.hasOverwaterVillas),
        source,
        updatedAt: new Date(),
      },
    });
  }

  async syncMasterHotelFlags(masterHotelId: string) {
    const beach = await this.prisma.resortBeachInfo.findUnique({ where: { masterHotelId } });
    const infra = await this.prisma.resortInfrastructure.findUnique({ where: { masterHotelId } });

    await this.prisma.masterHotel.update({
      where: { id: masterHotelId },
      data: {
        isBeachfront: beach?.beachDistanceCategory === 'BEACHFRONT',
        hasPrivateBeach: beach?.beachType === 'PRIVATE',
        hasWaterpark: infra?.hasWaterpark ?? false,
        hasOverwaterVillas: infra?.hasOverwaterVillas ?? false,
        isAdultsOnly: infra?.hasAdultsOnlyZone ?? false,
        isUltraAllInclusive: Boolean(infra?.ultraAiDetails),
        isResort: true,
      },
    });
  }
}
