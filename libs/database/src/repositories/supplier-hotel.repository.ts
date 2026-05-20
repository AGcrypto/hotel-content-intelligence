import { Injectable } from '@nestjs/common';
import { ContentProvider, IngestionStatus, SupplierHotel } from '@prisma/client';
import { PrismaService } from '../prisma.service';

export interface UpsertSupplierHotelInput {
  provider: ContentProvider;
  externalId: string;
  name: string;
  normalizedName?: string;
  starRating?: number;
  countryCode?: string;
  cityName?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  geoHash?: string;
  rawDataChecksum?: string;
  providerMetadata?: Record<string, unknown>;
  syncVersion?: string;
}

@Injectable()
export class SupplierHotelRepository {
  constructor(private readonly prisma: PrismaService) {}

  async upsert(input: UpsertSupplierHotelInput): Promise<SupplierHotel> {
    return this.prisma.supplierHotel.upsert({
      where: {
        provider_externalId: {
          provider: input.provider,
          externalId: input.externalId,
        },
      },
      create: {
        provider: input.provider,
        externalId: input.externalId,
        name: input.name,
        normalizedName: input.normalizedName,
        starRating: input.starRating,
        countryCode: input.countryCode,
        cityName: input.cityName,
        address: input.address,
        latitude: input.latitude,
        longitude: input.longitude,
        geoHash: input.geoHash,
        rawDataChecksum: input.rawDataChecksum,
        providerMetadata: input.providerMetadata as object,
        syncVersion: input.syncVersion,
        ingestionStatus: IngestionStatus.COMPLETED,
        lastSyncAt: new Date(),
      },
      update: {
        name: input.name,
        normalizedName: input.normalizedName,
        starRating: input.starRating,
        countryCode: input.countryCode,
        cityName: input.cityName,
        address: input.address,
        latitude: input.latitude,
        longitude: input.longitude,
        geoHash: input.geoHash,
        rawDataChecksum: input.rawDataChecksum,
        providerMetadata: input.providerMetadata as object,
        syncVersion: input.syncVersion,
        ingestionStatus: IngestionStatus.COMPLETED,
        lastSyncAt: new Date(),
        isDeleted: false,
      },
    });
  }

  async findUnmapped(limit = 100): Promise<SupplierHotel[]> {
    return this.prisma.supplierHotel.findMany({
      where: {
        mappingStatus: 'UNMAPPED',
        isDeleted: false,
        ingestionStatus: IngestionStatus.COMPLETED,
      },
      take: limit,
      orderBy: { updatedAt: 'asc' },
    });
  }

  async findById(id: string): Promise<SupplierHotel | null> {
    return this.prisma.supplierHotel.findUnique({ where: { id } });
  }
}
