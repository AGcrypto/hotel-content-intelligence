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
export class SletatProvider implements IHotelProvider {
  readonly provider = ContentProvider.SLETAT;
  readonly displayName = 'Sletat';

  constructor(private readonly config: ConfigService) {}

  async fetchIncrementalBatch(options: ProviderSyncOptions): Promise<ProviderSyncPage> {
    const limit = options.limit ?? 100;

    if (isMockDataMode(this.config)) {
      return this.fixtureBatch(options, limit);
    }

    const apiUrl = this.config.get<string>('SLETAT_API_URL');
    const apiKey = this.config.get<string>('SLETAT_API_KEY');

    if (!apiUrl || !apiKey) {
      return this.fixtureBatch(options, limit);
    }

    try {
      const params = new URLSearchParams({
        apiKey,
        limit: String(limit),
        ...(options.cursor ? { cursor: options.cursor } : {}),
        ...(options.since ? { since: options.since.toISOString() } : {}),
      });

      const response = await fetch(`${apiUrl}/hotels?${params}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(30000),
      });

      if (!response.ok) {
        throw new Error(`Sletat API error: ${response.status}`);
      }

      const data = (await response.json()) as SletatApiResponse;
      return {
        hotels: data.hotels.map((h) => this.mapToPayload(h)),
        nextCursor: data.nextCursor,
        hasMore: data.hasMore ?? false,
        syncVersion: data.syncVersion ?? new Date().toISOString(),
      };
    } catch {
      return this.fixtureBatch(options, limit);
    }
  }

  async fetchHotelById(externalId: string): Promise<RawSupplierHotelPayload | null> {
    const batch = await this.fetchIncrementalBatch({ limit: 100 });
    return batch.hotels.find((h) => h.externalId === externalId) ?? null;
  }

  async healthCheck(): Promise<boolean> {
    if (isMockDataMode(this.config)) return true;
    const apiUrl = this.config.get<string>('SLETAT_API_URL');
    if (!apiUrl) return true;
    try {
      const res = await fetch(`${apiUrl}/health`, { signal: AbortSignal.timeout(5000) });
      return res.ok;
    } catch {
      return false;
    }
  }

  private fixtureBatch(options: ProviderSyncOptions, limit: number): ProviderSyncPage {
    const hotels = filterFixturesByCountry(PREMIUM_RESORT_FIXTURES, options.countryCodes).slice(
      0,
      limit,
    );
    return {
      hotels,
      hasMore: false,
      syncVersion: new Date().toISOString(),
    };
  }

  private mapToPayload(raw: SletatHotelRaw): RawSupplierHotelPayload {
    return {
      externalId: String(raw.id),
      name: raw.name,
      starRating: raw.stars,
      countryCode: raw.countryCode,
      cityName: raw.city,
      address: raw.address,
      latitude: raw.lat,
      longitude: raw.lng,
      amenities: raw.amenities,
      photos: raw.photos?.map((p) => ({ url: p.url, category: p.type })),
      metadata: { source: 'sletat', rawId: raw.id },
    };
  }
}

interface SletatApiResponse {
  hotels: SletatHotelRaw[];
  nextCursor?: string;
  hasMore?: boolean;
  syncVersion?: string;
}

interface SletatHotelRaw {
  id: number;
  name: string;
  stars?: number;
  countryCode: string;
  city?: string;
  address?: string;
  lat?: number;
  lng?: number;
  amenities?: string[];
  photos?: Array<{ url: string; type?: string }>;
}
