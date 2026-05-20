import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const config = new DocumentBuilder()
    .setTitle('Hotel Content Intelligence API')
    .setDescription('Premium resort content platform — ingestion, mapping, enrichment, search')
    .setVersion('1.0')
    .addTag('ingestion')
    .addTag('mapping')
    .addTag('hotels')
    .addTag('search')
    .build();

  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config));
  const port = process.env.PORT ?? 3000;
  await app.listen(port);
}

bootstrap();
