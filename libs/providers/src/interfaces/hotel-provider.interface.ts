import { ContentProvider } from '@prisma/client';
import { RawSupplierHotelPayload } from '@hotelier/common';

export interface ProviderSyncOptions {
  cursor?: string;
  since?: Date;
  limit?: number;
  countryCodes?: string[];
}

export interface ProviderSyncPage {
  hotels: RawSupplierHotelPayload[];
  nextCursor?: string;
  hasMore: boolean;
  syncVersion: string;
}

export interface IHotelProvider {
  readonly provider: ContentProvider;
  readonly displayName: string;

  fetchIncrementalBatch(options: ProviderSyncOptions): Promise<ProviderSyncPage>;
  fetchHotelById(externalId: string): Promise<RawSupplierHotelPayload | null>;
  healthCheck(): Promise<boolean>;
}

export const HOTEL_PROVIDER = Symbol('HOTEL_PROVIDER');
