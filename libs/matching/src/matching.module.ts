import { Module } from '@nestjs/common';
import { NormalizationModule } from '@hotelier/normalization';
import { GeoModule } from '@hotelier/geo';
import { MatchingEngineService } from './services/matching-engine.service';
import { DeterministicMatcherService } from './services/deterministic-matcher.service';
import { FuzzyMatcherService } from './services/fuzzy-matcher.service';
import { SemanticMatcherService } from './services/semantic-matcher.service';
import { ConfidenceScorerService } from './services/confidence-scorer.service';

@Module({
  imports: [NormalizationModule, GeoModule],
  providers: [
    MatchingEngineService,
    DeterministicMatcherService,
    FuzzyMatcherService,
    SemanticMatcherService,
    ConfidenceScorerService,
  ],
  exports: [MatchingEngineService, ConfidenceScorerService],
})
export class MatchingModule {}
