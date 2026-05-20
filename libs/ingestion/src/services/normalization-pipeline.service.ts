import { Injectable } from '@nestjs/common';
import { ContentProvider } from '@prisma/client';
import { RawSupplierHotelPayload } from '@hotelier/common';
import {
  HotelEligibilityFilterService,
  HotelNameNormalizerService,
} from '@hotelier/normalization';
import { GeoHashService } from '@hotelier/geo';
import { SupplierHotelRepository, RawPayloadRepository, PrismaService } from '@hotelier/database';

export interface PipelineResult {
  supplierHotelId: string;
  skipped: boolean;
  created: boolean;
  skipReason?: string;
}

@Injectable()
export class NormalizationPipelineService {
  constructor(
    private readonly eligibilityFilter: HotelEligibilityFilterService,
    private readonly nameNormalizer: HotelNameNormalizerService,
    private readonly geoHash: GeoHashService,
    private readonly supplierRepo: SupplierHotelRepository,
    private readonly rawPayloadRepo: RawPayloadRepository,
    private readonly prisma: PrismaService,
  ) {}

  async process(
    provider: ContentProvider,
    payload: RawSupplierHotelPayload,
  ): Promise<PipelineResult> {
    const eligibility = this.eligibilityFilter.evaluate({
      starRating: payload.starRating,
      countryCode: payload.countryCode,
      name: payload.name,
    });

    if (!eligibility.eligible) {
      return {
        supplierHotelId: '',
        skipped: true,
        created: false,
        skipReason: eligibility.reasons.join(','),
      };
    }

    const normalized = this.nameNormalizer.normalize(payload.name);
    const checksum = this.rawPayloadRepo.computeChecksum(payload);

    let geoHash: string | undefined;
    if (payload.latitude !== undefined && payload.longitude !== undefined) {
      geoHash = this.geoHash.encode(payload.latitude, payload.longitude);
    }

    const existing = await this.prisma.supplierHotel.findUnique({
      where: {
        provider_externalId: { provider, externalId: payload.externalId },
      },
    });
    const isCreate = !existing;

    const hotel = await this.supplierRepo.upsert({
      provider,
      externalId: payload.externalId,
      name: payload.name,
      normalizedName: normalized.normalized,
      starRating: payload.starRating,
      countryCode: payload.countryCode,
      cityName: payload.cityName,
      address: payload.address,
      latitude: payload.latitude,
      longitude: payload.longitude,
      geoHash,
      rawDataChecksum: checksum,
      providerMetadata: payload.metadata,
    });

    return {
      supplierHotelId: hotel.id,
      skipped: false,
      created: isCreate,
    };
  }
}
