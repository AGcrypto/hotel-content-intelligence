/**
 * CLI: run full ingest → map → enrich pipeline (no workers required).
 * Usage: npx ts-node -r tsconfig-paths/register scripts/run-pipeline.ts
 */
import { NestFactory } from '@nestjs/core';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ContentProvider } from '@prisma/client';
import { validateEnv } from '@hotelier/common';
import { DatabaseModule } from '@hotelier/database';
import { IngestionModule, PipelineRunnerService } from '@hotelier/ingestion';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    DatabaseModule,
    IngestionModule,
  ],
})
class PipelineCliModule {}

async function main() {
  const countries = process.argv.slice(2).length
    ? process.argv.slice(2)
    : ['TR', 'AE', 'MV'];

  const app = await NestFactory.createApplicationContext(PipelineCliModule, {
    logger: ['error', 'warn', 'log'],
  });

  const runner = app.get(PipelineRunnerService);
  const result = await runner.runFullPipeline({
    provider: ContentProvider.SLETAT,
    countryCodes: countries,
  });

  console.log(JSON.stringify(result, null, 2));
  await app.close();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
