import { Injectable } from '@nestjs/common';
import {
  MatchCandidate,
  MatchResult,
  SupplierMatchInput,
  ThresholdConfig,
} from '@hotelier/common';
import { DeterministicMatcherService } from './deterministic-matcher.service';
import { FuzzyMatcherService } from './fuzzy-matcher.service';
import { SemanticMatcherService } from './semantic-matcher.service';
import { ConfidenceScorerService } from './confidence-scorer.service';

/**
 * Multi-stage matching pipeline (strict order):
 * 1. Normalization (caller responsibility)
 * 2. Deterministic (exact name + geo + country/city)
 * 3. Fuzzy (Levenshtein, Jaro-Winkler, token, cosine)
 * 4. Manual review queue (medium confidence)
 * 5. Semantic AI (only when fuzzy inconclusive)
 */
@Injectable()
export class MatchingEngineService {
  constructor(
    private readonly deterministicMatcher: DeterministicMatcherService,
    private readonly fuzzyMatcher: FuzzyMatcherService,
    private readonly semanticMatcher: SemanticMatcherService,
    private readonly confidenceScorer: ConfidenceScorerService,
  ) {}

  async match(
    supplier: SupplierMatchInput,
    candidates: MatchCandidate[],
    config: ThresholdConfig & { geoRadiusMeters: number },
  ): Promise<MatchResult> {
    // Level 1: Deterministic
    const deterministic = this.deterministicMatcher.match(
      supplier,
      candidates,
      config.geoRadiusMeters,
    );
    if (deterministic && deterministic.breakdown.total >= config.autoMap) {
      return this.buildResult(deterministic.candidate.masterHotelId, deterministic.breakdown, config);
    }

    // Level 2: Fuzzy
    const fuzzy = this.fuzzyMatcher.findBestMatch(
      supplier,
      candidates,
      config.geoRadiusMeters,
    );
    if (fuzzy && fuzzy.breakdown.total >= config.autoMap) {
      return this.buildResult(fuzzy.candidate.masterHotelId, fuzzy.breakdown, config);
    }

    if (fuzzy && fuzzy.breakdown.total >= config.manualReview) {
      return this.buildResult(fuzzy.candidate.masterHotelId, fuzzy.breakdown, config);
    }

    // Level 3: Semantic (only if fuzzy found a candidate but below review threshold)
    if (fuzzy && fuzzy.breakdown.total < config.manualReview) {
      const semantic = await this.semanticMatcher.findBestMatch(supplier, candidates);
      if (semantic && semantic.breakdown.total > fuzzy.breakdown.total) {
        return this.buildResult(semantic.candidate.masterHotelId, semantic.breakdown, config);
      }
    }

    if (fuzzy) {
      return this.buildResult(fuzzy.candidate.masterHotelId, fuzzy.breakdown, config);
    }

    return {
      masterHotelId: null,
      confidenceScore: 0,
      scoringBreakdown: { total: 0, level: 'DETERMINISTIC' },
      matchLevel: 'DETERMINISTIC',
      action: 'CREATE_NEW',
    };
  }

  private buildResult(
    masterHotelId: string,
    breakdown: MatchResult['scoringBreakdown'],
    config: ThresholdConfig,
  ): MatchResult {
    const action = this.confidenceScorer.resolveAction(breakdown.total, config);
    return {
      masterHotelId,
      confidenceScore: breakdown.total,
      scoringBreakdown: breakdown,
      matchLevel: breakdown.level,
      action,
    };
  }
}
