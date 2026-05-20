import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().url(),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().default(6379),
  REDIS_PASSWORD: z.string().optional(),
  OPENSEARCH_NODE: z.string().url().optional(),
  OPENSEARCH_INDEX: z.string().default('hotels'),
  STORAGE_PROVIDER: z.enum(['minio', 's3', 'r2']).default('minio'),
  STORAGE_ENDPOINT: z.string().optional(),
  STORAGE_ACCESS_KEY: z.string().optional(),
  STORAGE_SECRET_KEY: z.string().optional(),
  STORAGE_BUCKET: z.string().default('hotelier-media'),
  STORAGE_REGION: z.string().default('us-east-1'),
  STORAGE_CDN_BASE_URL: z.string().optional(),
  /** When true (default in dev without API keys), uses built-in resort fixtures — no external APIs */
  USE_MOCK_DATA: z
    .string()
    .transform((v) => v === 'true')
    .optional(),
  STORAGE_MOCK: z
    .string()
    .transform((v) => v === 'true')
    .optional(),
  SLETAT_API_URL: z.string().url().optional(),
  SLETAT_API_KEY: z.string().optional(),
  EXPEDIA_API_URL: z.string().url().optional(),
  EXPEDIA_API_KEY: z.string().optional(),
  GOOGLE_PLACES_API_KEY: z.string().optional(),
  MAPPING_AUTO_THRESHOLD: z.coerce.number().default(90),
  MAPPING_REVIEW_THRESHOLD: z.coerce.number().default(70),
  MAPPING_REJECT_THRESHOLD: z.coerce.number().default(40),
  GEO_MATCH_RADIUS_METERS: z.coerce.number().default(500),
  ENRICHMENT_RATE_LIMIT_PER_MINUTE: z.coerce.number().default(30),
  INGESTION_BATCH_SIZE: z.coerce.number().default(100),
  KAFKA_ENABLED: z
    .string()
    .transform((v) => v === 'true')
    .default('false'),
  KAFKA_BROKERS: z.string().optional(),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  SERVICE_NAME: z.string().default('hotel-content-api'),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  return envSchema.parse(config);
}
