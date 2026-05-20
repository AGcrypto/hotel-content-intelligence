import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../apps/hotel-content-api/src/app.module';
import { PrismaService } from '@hotelier/database';
import { getQueueToken } from '@nestjs/bullmq';
import { QUEUE_NAMES } from '@hotelier/common';
import { OpenSearchBootstrapService } from '@hotelier/search';
import { HotelSearchService } from '@hotelier/search';

const mockQueue = {
  add: jest.fn().mockResolvedValue({ id: 'job-1' }),
};

describe('HotelContentApi (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        onModuleInit: jest.fn(),
        onModuleDestroy: jest.fn(),
        $connect: jest.fn(),
        $disconnect: jest.fn(),
        masterHotel: { findMany: jest.fn().mockResolvedValue([]), findUnique: jest.fn() },
        hotelMappingReview: { findMany: jest.fn().mockResolvedValue([]) },
      })
      .overrideProvider(OpenSearchBootstrapService)
      .useValue({ onModuleInit: jest.fn(), ensureIndex: jest.fn() })
      .overrideProvider(HotelSearchService)
      .useValue({ search: jest.fn().mockResolvedValue({ hits: { hits: [] } }) })
      .overrideProvider(getQueueToken(QUEUE_NAMES.INGESTION))
      .useValue(mockQueue)
      .overrideProvider(getQueueToken(QUEUE_NAMES.MAPPING))
      .useValue(mockQueue)
      .overrideProvider(getQueueToken(QUEUE_NAMES.ENRICHMENT))
      .useValue(mockQueue)
      .overrideProvider(getQueueToken(QUEUE_NAMES.MEDIA_PROCESSING))
      .useValue(mockQueue)
      .overrideProvider(getQueueToken(QUEUE_NAMES.SEARCH_INDEX))
      .useValue(mockQueue)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  }, 30000);

  afterAll(async () => {
    await app?.close();
  });

  it('GET /health', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect((res) => {
        expect(res.body.status).toBe('ok');
      });
  });

  it('GET /api/v1/pipeline/status returns mock mode', () => {
    return request(app.getHttpServer())
      .get('/api/v1/pipeline/status')
      .expect(200)
      .expect((res) => {
        expect(res.body.mockMode).toBe(true);
        expect(res.body.providers).toContain('SLETAT');
      });
  });

  it('POST /api/v1/ingestion/sync queues job', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/ingestion/sync')
      .send({ countryCodes: ['TR'] });

    expect([200, 201]).toContain(res.status);
    expect(res.body.status).toBe('queued');
    expect(res.body.jobId).toBeDefined();
  });
});
