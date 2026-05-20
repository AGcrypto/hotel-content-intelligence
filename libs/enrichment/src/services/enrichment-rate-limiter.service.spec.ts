import { EnrichmentRateLimiterService } from './enrichment-rate-limiter.service';
import { ContentProvider } from '@prisma/client';

describe('EnrichmentRateLimiterService', () => {
  it('allows requests within limit', async () => {
    const config = {
      get: jest.fn().mockReturnValue(5),
    };
    const limiter = new EnrichmentRateLimiterService(config as never);

    const start = Date.now();
    for (let i = 0; i < 5; i++) {
      await limiter.acquire(ContentProvider.GOOGLE_PLACES);
    }
    expect(Date.now() - start).toBeLessThan(500);
  });
});
