import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ContentProvider } from '@prisma/client';

interface RateLimitBucket {
  timestamps: number[];
}

@Injectable()
export class EnrichmentRateLimiterService {
  private readonly buckets = new Map<string, RateLimitBucket>();

  constructor(private readonly config: ConfigService) {}

  async acquire(provider: ContentProvider): Promise<void> {
    const limit = this.getLimitForProvider(provider);
    const key = provider;
    const bucket = this.buckets.get(key) ?? { timestamps: [] };
    const now = Date.now();
    const windowMs = 60_000;

    bucket.timestamps = bucket.timestamps.filter((t) => now - t < windowMs);

    if (bucket.timestamps.length >= limit) {
      const oldest = bucket.timestamps[0];
      const waitMs = windowMs - (now - oldest) + 50;
      await sleep(waitMs);
      return this.acquire(provider);
    }

    bucket.timestamps.push(now);
    this.buckets.set(key, bucket);
  }

  private getLimitForProvider(provider: ContentProvider): number {
    const defaultLimit = this.config.get<number>('ENRICHMENT_RATE_LIMIT_PER_MINUTE', 30);
    const overrides: Partial<Record<ContentProvider, number>> = {
      GOOGLE_PLACES: 60,
      OPENSTREETMAP: 30,
      OFFICIAL_WEBSITE: 30,
      AI_GENERATED: 10,
    };
    return overrides[provider] ?? defaultLimit;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
