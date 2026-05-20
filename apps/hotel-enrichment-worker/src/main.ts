import { NestFactory } from '@nestjs/core';
import { EnrichmentWorkerModule } from './enrichment-worker.module';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(EnrichmentWorkerModule);
  await app.init();
}

bootstrap();
