import { Injectable } from '@nestjs/common';
import { MasterHotel, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma.service';
import { uniqueSlug } from '@hotelier/common';

export type MasterHotelWithGeo = Prisma.MasterHotelGetPayload<{
  include: { geoData: true; aliases: true };
}>;

export interface CreateMasterHotelInput {
  canonicalName: string;
  normalizedName: string;
  starRating?: number;
  brandName?: string;
  chainName?: string;
  countryCode?: string;
  cityName?: string;
  latitude?: number;
  longitude?: number;
  geoHash?: string;
}

@Injectable()
export class MasterHotelRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByNormalizedName(normalizedName: string): Promise<MasterHotel | null> {
    return this.prisma.masterHotel.findFirst({
      where: { normalizedName, deletedAt: null },
    });
  }

  async findMatchCandidates(
    normalizedName: string,
    countryCode?: string,
    cityName?: string,
    limit = 20,
  ): Promise<MasterHotelWithGeo[]> {
    return this.prisma.masterHotel.findMany({
      where: {
        deletedAt: null,
        OR: [
          { normalizedName: { contains: normalizedName.split(' ')[0] } },
          ...(countryCode ? [{ geoData: { countryCode } }] : []),
        ],
      },
      include: { geoData: true, aliases: true },
      take: limit,
    });
  }

  async create(input: CreateMasterHotelInput): Promise<MasterHotel> {
    const slug = uniqueSlug(input.canonicalName);
    return this.prisma.masterHotel.create({
      data: {
        canonicalName: input.canonicalName,
        normalizedName: input.normalizedName,
        slug,
        starRating: input.starRating,
        brandName: input.brandName,
        chainName: input.chainName,
        ...(input.latitude &&
          input.longitude &&
          input.geoHash && {
            geoData: {
              create: {
                latitude: input.latitude,
                longitude: input.longitude,
                geoHash: input.geoHash,
                countryCode: input.countryCode ?? 'XX',
                cityName: input.cityName,
              },
            },
          }),
        aliases: {
          create: {
            aliasName: input.canonicalName,
            normalizedAlias: input.normalizedName,
          },
        },
      },
    });
  }

  async mergeHotels(
    targetId: string,
    sourceIds: string[],
    tx?: Prisma.TransactionClient,
  ): Promise<MasterHotel> {
    const client = tx ?? this.prisma;
    for (const sourceId of sourceIds) {
      await client.hotelSupplierMapping.updateMany({
        where: { masterHotelId: sourceId },
        data: { masterHotelId: targetId },
      });
      await client.masterHotel.update({
        where: { id: sourceId },
        data: { deletedAt: new Date(), isActive: false },
      });
    }
    return client.masterHotel.findUniqueOrThrow({ where: { id: targetId } });
  }

  /**
   * Split: move selected supplier mappings to a new master hotel entity.
   */
  async splitHotel(
    sourceMasterId: string,
    supplierHotelIds: string[],
    newCanonicalName: string,
    newNormalizedName: string,
  ): Promise<{ newMasterHotelId: string; movedMappings: number }> {
    return this.prisma.$transaction(async (tx) => {
      const source = await tx.masterHotel.findUniqueOrThrow({
        where: { id: sourceMasterId },
        include: { geoData: true },
      });

      const newMaster = await tx.masterHotel.create({
        data: {
          canonicalName: newCanonicalName,
          normalizedName: newNormalizedName,
          slug: uniqueSlug(newCanonicalName),
          starRating: source.starRating,
          brandName: source.brandName,
          chainName: source.chainName,
          ...(source.geoData && {
            geoData: {
              create: {
                latitude: source.geoData.latitude,
                longitude: source.geoData.longitude,
                geoHash: source.geoData.geoHash,
                countryCode: source.geoData.countryCode,
                cityName: source.geoData.cityName,
              },
            },
          }),
          aliases: {
            create: {
              aliasName: newCanonicalName,
              normalizedAlias: newNormalizedName,
            },
          },
        },
      });

      const updated = await tx.hotelSupplierMapping.updateMany({
        where: {
          masterHotelId: sourceMasterId,
          supplierHotelId: { in: supplierHotelIds },
        },
        data: { masterHotelId: newMaster.id, mappingStatus: 'MANUALLY_APPROVED' },
      });

      return { newMasterHotelId: newMaster.id, movedMappings: updated.count };
    });
  }
}
