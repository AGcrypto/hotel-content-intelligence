import { NestFactory } from '@nestjs/core';
import { MediaWorkerModule } from './media-worker.module';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(MediaWorkerModule);
  await app.init();
}

bootstrap();
