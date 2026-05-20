import { NestFactory } from '@nestjs/core';
import { SearchIndexerModule } from './search-indexer.module';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(SearchIndexerModule);
  await app.init();
}

bootstrap();
