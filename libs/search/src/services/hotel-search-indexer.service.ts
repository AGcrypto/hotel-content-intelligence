import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from '@elastic/elasticsearch';
import { PrismaService } from '@hotelier/database';
import { StructuredLogger } from '@hotelier/common';

export interface HotelSearchDocument {
  id: string;
  canonicalName: string;
  normalizedName: string;
  aliases: string[];
  countryCode?: string;
  cityName?: string;
  resortDistrict?: string;
  location?: { lat: number; lon: number };
  starRating?: number;
  tags: string[];
  isBeachfront: boolean;
  hasPrivateBeach: boolean;
  isAdultsOnly: boolean;
  isUltraAllInclusive: boolean;
  hasWaterpark: boolean;
  hasOverwaterVillas: boolean;
  qualityScore?: number;
  descriptions: Record<string, string>;
}

@Injectable()
export class HotelSearchIndexerService {
  private readonly logger = new StructuredLogger({ service: 'search-indexer' });
  private client: Client | null = null;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  private getClient(): Client {
    if (!this.client) {
      const node = this.config.get<string>('OPENSEARCH_NODE', 'http://localhost:9200');
      this.client = new Client({ node });
    }
    return this.client;
  }

  async indexMasterHotel(masterHotelId: string): Promise<void> {
    const doc = await this.buildDocument(masterHotelId);
    const index = this.config.get<string>('OPENSEARCH_INDEX', 'hotels');

    await this.getClient().index({
      index,
      id: masterHotelId,
      document: doc,
      refresh: true,
    });

    this.logger.info('Indexed hotel', { hotelId: masterHotelId });
  }

  private async buildDocument(masterHotelId: string): Promise<HotelSearchDocument> {
    const hotel = await this.prisma.masterHotel.findUniqueOrThrow({
      where: { id: masterHotelId },
      include: {
        aliases: true,
        geoData: true,
        tags: true,
        descriptions: true,
        qualityScore: true,
      },
    });

    const descriptions: Record<string, string> = {};
    for (const d of hotel.descriptions) {
      descriptions[d.language] = d.content;
    }

    return {
      id: hotel.id,
      canonicalName: hotel.canonicalName,
      normalizedName: hotel.normalizedName,
      aliases: hotel.aliases.map((a) => a.aliasName),
      countryCode: hotel.geoData?.countryCode,
      cityName: hotel.geoData?.cityName ?? undefined,
      resortDistrict: hotel.geoData?.resortDistrict ?? undefined,
      location: hotel.geoData
        ? { lat: Number(hotel.geoData.latitude), lon: Number(hotel.geoData.longitude) }
        : undefined,
      starRating: hotel.starRating ?? undefined,
      tags: hotel.tags.map((t) => t.tagCode),
      isBeachfront: hotel.isBeachfront,
      hasPrivateBeach: hotel.hasPrivateBeach,
      isAdultsOnly: hotel.isAdultsOnly,
      isUltraAllInclusive: hotel.isUltraAllInclusive,
      hasWaterpark: hotel.hasWaterpark,
      hasOverwaterVillas: hotel.hasOverwaterVillas,
      qualityScore: hotel.qualityScore ? Number(hotel.qualityScore.overallScore) : undefined,
      descriptions,
    };
  }
}
