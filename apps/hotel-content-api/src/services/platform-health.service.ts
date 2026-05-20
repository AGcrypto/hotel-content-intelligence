import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@hotelier/database';
import { isMockDataMode } from '@hotelier/common';
import Redis from 'ioredis';

export interface DependencyHealth {
  status: 'up' | 'down' | 'skipped';
  latencyMs?: number;
  message?: string;
}

export interface PlatformHealth {
  status: 'healthy' | 'degraded' | 'unhealthy';
  mockMode: boolean;
  dependencies: {
    postgres: DependencyHealth;
    redis: DependencyHealth;
    opensearch: DependencyHealth;
  };
  counts?: {
    masterHotels: number;
    supplierHotels: number;
    pendingReviews: number;
  };
}

@Injectable()
export class PlatformHealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async check(): Promise<PlatformHealth> {
    const [postgres, redis, opensearch] = await Promise.all([
      this.checkPostgres(),
      this.checkRedis(),
      this.checkOpenSearch(),
    ]);

    let counts: PlatformHealth['counts'];
    if (postgres.status === 'up') {
      const [masterHotels, supplierHotels, pendingReviews] = await Promise.all([
        this.prisma.masterHotel.count({ where: { deletedAt: null } }),
        this.prisma.supplierHotel.count({ where: { isDeleted: false } }),
        this.prisma.hotelMappingReview.count({ where: { status: 'pending' } }),
      ]);
      counts = { masterHotels, supplierHotels, pendingReviews };
    }

    const deps = [postgres, redis];
    const unhealthy = deps.some((d) => d.status === 'down');
    const degraded = opensearch.status === 'down' && !isMockDataMode(this.config);

    return {
      status: unhealthy ? 'unhealthy' : degraded ? 'degraded' : 'healthy',
      mockMode: isMockDataMode(this.config),
      dependencies: { postgres, redis, opensearch },
      counts,
    };
  }

  private async checkPostgres(): Promise<DependencyHealth> {
    const start = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'up', latencyMs: Date.now() - start };
    } catch (err) {
      return {
        status: 'down',
        message: err instanceof Error ? err.message : String(err),
      };
    }
  }

  private async checkRedis(): Promise<DependencyHealth> {
    const start = Date.now();
    const client = new Redis({
      host: this.config.get<string>('REDIS_HOST', 'localhost'),
      port: this.config.get<number>('REDIS_PORT', 6379),
      password: this.config.get<string>('REDIS_PASSWORD') || undefined,
      maxRetriesPerRequest: 1,
      connectTimeout: 3000,
      lazyConnect: true,
    });

    try {
      await client.connect();
      const pong = await client.ping();
      await client.quit();
      return {
        status: pong === 'PONG' ? 'up' : 'down',
        latencyMs: Date.now() - start,
      };
    } catch (err) {
      try {
        await client.quit();
      } catch {
        /* ignore */
      }
      return {
        status: 'down',
        message: err instanceof Error ? err.message : String(err),
      };
    }
  }

  private async checkOpenSearch(): Promise<DependencyHealth> {
    const node = this.config.get<string>('OPENSEARCH_NODE');
    if (!node) return { status: 'skipped', message: 'OPENSEARCH_NODE not set' };

    const start = Date.now();
    try {
      const res = await fetch(`${node}/_cluster/health`, { signal: AbortSignal.timeout(3000) });
      return {
        status: res.ok ? 'up' : 'down',
        latencyMs: Date.now() - start,
      };
    } catch (err) {
      return {
        status: 'down',
        message: err instanceof Error ? err.message : String(err),
      };
    }
  }
}
