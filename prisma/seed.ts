import { PrismaClient, ContentProvider } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const sources = [
    { provider: ContentProvider.OFFICIAL_WEBSITE, sourcePriority: 1, sourceReliabilityScore: 98, isEnrichmentSource: true, isIngestionSource: false, rateLimitPerMinute: 30 },
    { provider: ContentProvider.GOOGLE_PLACES, sourcePriority: 2, sourceReliabilityScore: 92, isEnrichmentSource: true, isIngestionSource: false, rateLimitPerMinute: 60 },
    { provider: ContentProvider.EXPEDIA, sourcePriority: 3, sourceReliabilityScore: 90, isEnrichmentSource: false, isIngestionSource: true, rateLimitPerMinute: 120 },
    { provider: ContentProvider.HOTELBEDS, sourcePriority: 4, sourceReliabilityScore: 88, isEnrichmentSource: false, isIngestionSource: true, rateLimitPerMinute: 120 },
    { provider: ContentProvider.SLETAT, sourcePriority: 10, sourceReliabilityScore: 75, isEnrichmentSource: false, isIngestionSource: true, rateLimitPerMinute: 60 },
    { provider: ContentProvider.INTERNAL, sourcePriority: 50, sourceReliabilityScore: 70, isEnrichmentSource: true, isIngestionSource: false, rateLimitPerMinute: 1000 },
    { provider: ContentProvider.AI_GENERATED, sourcePriority: 99, sourceReliabilityScore: 50, isEnrichmentSource: true, isIngestionSource: false, rateLimitPerMinute: 10 },
  ];

  for (const s of sources) {
    await prisma.contentSourceConfig.upsert({
      where: { provider: s.provider },
      create: s,
      update: {
        sourcePriority: s.sourcePriority,
        sourceReliabilityScore: s.sourceReliabilityScore,
        isEnrichmentSource: s.isEnrichmentSource,
        isIngestionSource: s.isIngestionSource,
        rateLimitPerMinute: s.rateLimitPerMinute,
      },
    });
  }

  console.log(`Seeded ${sources.length} content source configs`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
