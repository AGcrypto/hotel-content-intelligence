import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from '@elastic/elasticsearch';

export interface HotelSearchQuery {
  query?: string;
  countryCode?: string;
  cityName?: string;
  lat?: number;
  lon?: number;
  radiusKm?: number;
  filters?: {
    beachfront?: boolean;
    privateBeach?: boolean;
    adultsOnly?: boolean;
    ultraAllInclusive?: boolean;
    waterpark?: boolean;
    familyResort?: boolean;
    overwaterVillas?: boolean;
    minQualityScore?: number;
  };
  from?: number;
  size?: number;
}

@Injectable()
export class HotelSearchService {
  private client: Client | null = null;

  constructor(private readonly config: ConfigService) {}

  private getClient(): Client {
    if (!this.client) {
      this.client = new Client({
        node: this.config.get<string>('OPENSEARCH_NODE', 'http://localhost:9200'),
      });
    }
    return this.client;
  }

  async search(params: HotelSearchQuery) {
    const index = this.config.get<string>('OPENSEARCH_INDEX', 'hotels');
    const must: object[] = [];
    const filter: object[] = [{ term: { isActive: true } }];

    if (params.query) {
      must.push({
        multi_match: {
          query: params.query,
          fields: ['canonicalName^3', 'aliases^2', 'normalizedName', 'descriptions.*'],
          fuzziness: 'AUTO',
        },
      });
    }

    if (params.countryCode) {
      filter.push({ term: { countryCode: params.countryCode } });
    }

    if (params.filters?.beachfront) filter.push({ term: { isBeachfront: true } });
    if (params.filters?.privateBeach) filter.push({ term: { hasPrivateBeach: true } });
    if (params.filters?.adultsOnly) filter.push({ term: { isAdultsOnly: true } });
    if (params.filters?.ultraAllInclusive) filter.push({ term: { isUltraAllInclusive: true } });
    if (params.filters?.waterpark) filter.push({ term: { hasWaterpark: true } });
    if (params.filters?.overwaterVillas) filter.push({ term: { hasOverwaterVillas: true } });

    if (params.lat && params.lon && params.radiusKm) {
      filter.push({
        geo_distance: {
          distance: `${params.radiusKm}km`,
          location: { lat: params.lat, lon: params.lon },
        },
      });
    }

    const body = {
      query: {
        bool: {
          must: must.length ? must : [{ match_all: {} }],
          filter,
        },
      },
      from: params.from ?? 0,
      size: params.size ?? 20,
    };

    return this.getClient().search({ index, body });
  }
}
