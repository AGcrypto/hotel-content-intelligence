import { PipelineRunnerService } from './pipeline-runner.service';
import { ContentProvider } from '@prisma/client';

describe('PipelineRunnerService', () => {
  it('aggregates ingestion, mapping, and enrichment results', async () => {
    const config = {
      get: jest.fn((key: string, def?: number) => {
        const map: Record<string, number> = {
          MAPPING_AUTO_THRESHOLD: 90,
          MAPPING_REVIEW_THRESHOLD: 70,
          MAPPING_REJECT_THRESHOLD: 40,
          GEO_MATCH_RADIUS_METERS: 500,
        };
        return map[key] ?? def;
      }),
    };

    const prisma = {
      supplierHotel: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'sup-1' },
          { id: 'sup-2' },
        ]),
      },
    };

    const ingestion = {
      runIncrementalSync: jest.fn().mockResolvedValue({
        processed: 5,
        created: 3,
        updated: 2,
        skipped: 0,
        failed: 0,
        provider: ContentProvider.SLETAT,
        errors: [],
      }),
    };

    const masterHotelFactory = {
      processSupplierHotel: jest
        .fn()
        .mockResolvedValueOnce({ action: 'CREATE_NEW', masterHotelId: 'm-1' })
        .mockResolvedValueOnce({ action: 'AUTO_MAP', masterHotelId: 'm-2' }),
    };

    const enrichment = {
      enrichMasterHotel: jest.fn().mockResolvedValue(undefined),
    };

    const taxonomy = {
      applyTagsFromContent: jest.fn().mockResolvedValue(3),
    };

    const searchIndexer = {
      indexMasterHotel: jest.fn().mockResolvedValue(undefined),
    };

    const runner = new PipelineRunnerService(
      config as never,
      prisma as never,
      ingestion as never,
      masterHotelFactory as never,
      enrichment as never,
      taxonomy as never,
      searchIndexer as never,
    );

    const result = await runner.runFullPipeline({ countryCodes: ['TR'] });

    expect(result.ingestion.processed).toBe(5);
    expect(result.mapping.processed).toBe(2);
    expect(result.mapping.created).toBe(1);
    expect(result.mapping.autoMapped).toBe(1);
    expect(result.enrichment.enriched).toBe(2);
    expect(enrichment.enrichMasterHotel).toHaveBeenCalledTimes(2);
  });
});
