import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from '@hotelier/database';
import { EnrichmentOrchestratorService } from './services/enrichment-orchestrator.service';
import { CanonicalContentResolverService } from './services/canonical-content-resolver.service';
import { AiContentGeneratorService } from './services/ai-content-generator.service';
import { ResortIntelligenceService } from './services/resort-intelligence.service';
import { EnrichmentRateLimiterService } from './services/enrichment-rate-limiter.service';
import { GooglePlacesEnrichmentSource } from './sources/google-places-enrichment.source';
import { OpenStreetMapEnrichmentSource } from './sources/openstreetmap-enrichment.source';
import { MockEnrichmentSource } from './sources/mock-enrichment.source';
import { HotelTaxonomyService } from './services/hotel-taxonomy.service';

@Module({
  imports: [ConfigModule, DatabaseModule],
  providers: [
    EnrichmentOrchestratorService,
    CanonicalContentResolverService,
    AiContentGeneratorService,
    ResortIntelligenceService,
    EnrichmentRateLimiterService,
    GooglePlacesEnrichmentSource,
    OpenStreetMapEnrichmentSource,
    MockEnrichmentSource,
    HotelTaxonomyService,
  ],
  exports: [
    EnrichmentOrchestratorService,
    CanonicalContentResolverService,
    ResortIntelligenceService,
    HotelTaxonomyService,
  ],
})
export class EnrichmentModule {}
