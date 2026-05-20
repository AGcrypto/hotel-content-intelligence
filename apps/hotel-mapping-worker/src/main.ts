import { NestFactory } from '@nestjs/core';
import { MappingWorkerModule } from './mapping-worker.module';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(MappingWorkerModule);
  await app.init();
}

bootstrap();
