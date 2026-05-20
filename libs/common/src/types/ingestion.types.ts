import { ContentProvider } from '@prisma/client';

export interface RawSupplierHotelPayload {
  externalId: string;
  name: string;
  starRating?: number;
  countryCode?: string;
  cityName?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  descriptions?: Record<string, string>;
  amenities?: string[];
  photos?: SupplierPhotoRef[];
  rooms?: SupplierRoomPayload[];
  metadata?: Record<string, unknown>;
}

export interface SupplierPhotoRef {
  url: string;
  category?: string;
  width?: number;
  height?: number;
}

export interface SupplierRoomPayload {
  externalId: string;
  name: string;
  description?: string;
  maxOccupancy?: number;
}

export interface IngestionBatchResult {
  provider: ContentProvider;
  processed: number;
  created: number;
  updated: number;
  skipped: number;
  failed: number;
  errors: Array<{ externalId: string; error: string }>;
}

export interface SyncCheckpointUpdate {
  lastSyncAt: Date;
  lastSyncVersion?: string;
  cursor?: string;
  statistics: Record<string, number>;
}
