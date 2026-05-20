process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.DATABASE_URL ??
  'postgresql://hotelier:hotelier_secret@localhost:5432/hotelier_content';
process.env.REDIS_HOST = process.env.REDIS_HOST ?? 'localhost';
process.env.REDIS_PORT = process.env.REDIS_PORT ?? '6379';
process.env.OPENSEARCH_NODE = process.env.OPENSEARCH_NODE ?? 'http://localhost:9200';
process.env.KAFKA_ENABLED = 'false';
process.env.USE_MOCK_DATA = 'true';
process.env.STORAGE_MOCK = 'true';
