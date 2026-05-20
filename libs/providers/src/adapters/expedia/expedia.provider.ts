import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ContentProvider } from '@prisma/client';
import {
  filterFixturesByCountry,
  isMockDataMode,
  PREMIUM_RESORT_FIXTURES,
  RawSupplierHotelPayload,
} from '@hotelier/common';
import {
  IHotelProvider,
  ProviderSyncOptions,
  ProviderSyncPage,
} from '../../interfaces/hotel-provider.interface';

@Injectable()
export class ExpediaProvider implements IHotelProvider {
  readonly provider = ContentProvider.EXPEDIA;
  readonly displayName = 'Expedia';

  constructor(private readonly config: ConfigService) {}

  async fetchIncrementalBatch(options: ProviderSyncOptions): Promise<ProviderSyncPage> {
    const limit = options.limit ?? 100;

    if (isMockDataMode(this.config)) {
      return this.fixtureBatch(options, limit);
    }

    const apiKey = this.config.get<string>('EXPEDIA_API_KEY');
    const apiUrl = this.config.get<string>(
      'EXPEDIA_API_URL',
      'https://api.ean.com/v3/properties',
    );

    if (!apiKey) {
      return this.fixtureBatch(options, limit);
    }

    const params = new URLSearchParams({
      limit: String(limit),
      ...(options.cursor ? { cursor: options.cursor } : {}),
      ...(options.since ? { modified_since: options.since.toISOString() } : {}),
    });

    const response = await fetch(`${apiUrl}?${params}`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      throw new Error(`Expedia API error: ${response.status}`);
    }

    const data = (await response.json()) as ExpediaListResponse;
    return {
      hotels: (data.properties ?? []).map((p) => this.mapProperty(p)),
      nextCursor: data.nextCursor,
      hasMore: Boolean(data.nextCursor),
      syncVersion: data.syncVersion ?? new Date().toISOString(),
    };
  }

  async fetchHotelById(externalId: string): Promise<RawSupplierHotelPayload | null> {
    const batch = await this.fetchIncrementalBatch({ limit: 100 });
    return batch.hotels.find((h) => h.externalId === externalId) ?? null;
  }

  async healthCheck(): Promise<boolean> {
    if (isMockDataMode(this.config)) return true;
    return Boolean(this.config.get<string>('EXPEDIA_API_KEY'));
  }

  private fixtureBatch(options: ProviderSyncOptions, limit: number): ProviderSyncPage {
    const hotels = filterFixturesByCountry(PREMIUM_RESORT_FIXTURES, options.countryCodes)
      .map((h) => ({
        ...h,
        externalId: `exp-${h.externalId}`,
        metadata: { ...h.metadata, source: 'expedia-fixture' },
      }))
      .slice(0, limit);

    return {
      hotels,
      hasMore: false,
      syncVersion: new Date().toISOString(),
    };
  }

  private mapProperty(raw: ExpediaProperty): RawSupplierHotelPayload {
    return {
      externalId: raw.id,
      name: raw.name,
      starRating: raw.starRating,
      countryCode: raw.address?.countryCode,
      cityName: raw.address?.city,
      address: raw.address?.line1,
      latitude: raw.location?.latitude,
      longitude: raw.location?.longitude,
      amenities: raw.amenities,
      metadata: { source: 'expedia', propertyId: raw.id },
    };
  }
}

interface ExpediaListResponse {
  properties?: ExpediaProperty[];
  nextCursor?: string;
  syncVersion?: string;
}

interface ExpediaProperty {
  id: string;
  name: string;
  starRating?: number;
  address?: { line1?: string; city?: string; countryCode?: string };
  location?: { latitude?: number; longitude?: number };
  amenities?: string[];
}
