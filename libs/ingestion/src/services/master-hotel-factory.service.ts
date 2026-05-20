import { Injectable } from '@nestjs/common';
import { MappingStatus, MatchLevel } from '@prisma/client';
import { MatchResult, SupplierMatchInput } from '@hotelier/common';
import { MasterHotelRepository, MappingRepository, SupplierHotelRepository } from '@hotelier/database';
import { MatchingEngineService } from '@hotelier/matching';
import { MatchCandidate } from '@hotelier/common';
import { BrandNormalizerService } from '@hotelier/normalization';
import { DomainEventPublisherService, DOMAIN_EVENTS } from '@hotelier/events';

@Injectable()
export class MasterHotelFactoryService {
  constructor(
    private readonly masterRepo: MasterHotelRepository,
    private readonly supplierRepo: SupplierHotelRepository,
    private readonly mappingRepo: MappingRepository,
    private readonly matchingEngine: MatchingEngineService,
    private readonly brandNormalizer: BrandNormalizerService,
    private readonly events: DomainEventPublisherService,
  ) {}

  async processSupplierHotel(
    supplierHotelId: string,
    thresholds: { autoMap: number; manualReview: number; reject: number; geoRadiusMeters: number },
  ): Promise<{ action: string; masterHotelId?: string }> {
    const supplier = await this.supplierRepo.findById(supplierHotelId);
    if (!supplier || !supplier.normalizedName) {
      throw new Error(`Supplier hotel not found or not normalized: ${supplierHotelId}`);
    }

    const candidates = await this.loadCandidates(supplier.normalizedName, supplier.countryCode ?? undefined, supplier.cityName ?? undefined);

    const matchInput: SupplierMatchInput = {
      supplierHotelId: supplier.id,
      name: supplier.name,
      normalizedName: supplier.normalizedName,
      latitude: supplier.latitude ? Number(supplier.latitude) : undefined,
      longitude: supplier.longitude ? Number(supplier.longitude) : undefined,
      countryCode: supplier.countryCode ?? undefined,
      cityName: supplier.cityName ?? undefined,
    };

    const result = await this.matchingEngine.match(matchInput, candidates, thresholds);
    return this.applyMatchResult(supplier.id, supplier.name, supplier.normalizedName, result, {
      starRating: supplier.starRating ?? undefined,
      countryCode: supplier.countryCode ?? undefined,
      cityName: supplier.cityName ?? undefined,
      latitude: supplier.latitude ? Number(supplier.latitude) : undefined,
      longitude: supplier.longitude ? Number(supplier.longitude) : undefined,
      geoHash: supplier.geoHash ?? undefined,
    });
  }

  private async loadCandidates(
    normalizedName: string,
    countryCode?: string,
    cityName?: string,
  ): Promise<MatchCandidate[]> {
    const masters = await this.masterRepo.findMatchCandidates(
      normalizedName,
      countryCode,
      cityName,
    );
    return masters.map((m) => ({
      masterHotelId: m.id,
      canonicalName: m.canonicalName,
      normalizedName: m.normalizedName,
      latitude: m.geoData ? Number(m.geoData.latitude) : undefined,
      longitude: m.geoData ? Number(m.geoData.longitude) : undefined,
      countryCode: m.geoData?.countryCode,
      cityName: m.geoData?.cityName ?? undefined,
    }));
  }

  private async applyMatchResult(
    supplierHotelId: string,
    name: string,
    normalizedName: string,
    result: MatchResult,
    geo: {
      starRating?: number;
      countryCode?: string;
      cityName?: string;
      latitude?: number;
      longitude?: number;
      geoHash?: string;
    },
  ): Promise<{ action: string; masterHotelId?: string }> {
    if (result.action === 'CREATE_NEW' || !result.masterHotelId) {
      const brand = this.brandNormalizer.extractBrandFromName(name);
      const master = await this.masterRepo.create({
        canonicalName: name,
        normalizedName,
        starRating: geo.starRating,
        brandName: brand ?? undefined,
        countryCode: geo.countryCode,
        cityName: geo.cityName,
        latitude: geo.latitude,
        longitude: geo.longitude,
        geoHash: geo.geoHash,
      });

      await this.mappingRepo.createMapping({
        masterHotelId: master.id,
        supplierHotelId,
        confidenceScore: 100,
        matchLevel: MatchLevel.DETERMINISTIC,
        scoringBreakdown: { total: 100, level: 'DETERMINISTIC' },
        mappingStatus: MappingStatus.AUTO_MAPPED,
      });

      await this.events.publish({
        type: DOMAIN_EVENTS.MASTER_HOTEL_CREATED,
        aggregateId: master.id,
        payload: { supplierHotelId },
        timestamp: new Date(),
      });

      return { action: 'CREATE_NEW', masterHotelId: master.id };
    }

    if (result.action === 'AUTO_MAP') {
      await this.mappingRepo.createMapping({
        masterHotelId: result.masterHotelId,
        supplierHotelId,
        confidenceScore: result.confidenceScore,
        matchLevel: result.matchLevel as MatchLevel,
        scoringBreakdown: result.scoringBreakdown,
        mappingStatus: MappingStatus.AUTO_MAPPED,
      });

      await this.events.publish({
        type: DOMAIN_EVENTS.HOTEL_MAPPED,
        aggregateId: result.masterHotelId,
        payload: { supplierHotelId, confidence: result.confidenceScore },
        timestamp: new Date(),
      });

      return { action: 'AUTO_MAP', masterHotelId: result.masterHotelId };
    }

    if (result.action === 'MANUAL_REVIEW') {
      await this.mappingRepo.createReviewQueueItem({
        supplierHotelId,
        candidateMasterId: result.masterHotelId,
        confidenceScore: result.confidenceScore,
        scoringBreakdown: result.scoringBreakdown,
        matchLevel: result.matchLevel as MatchLevel,
      });

      await this.events.publish({
        type: DOMAIN_EVENTS.HOTEL_MAPPING_REVIEW_REQUIRED,
        aggregateId: supplierHotelId,
        payload: {
          candidateMasterId: result.masterHotelId,
          confidence: result.confidenceScore,
        },
        timestamp: new Date(),
      });

      return { action: 'MANUAL_REVIEW', masterHotelId: result.masterHotelId };
    }

    return { action: result.action };
  }
}
