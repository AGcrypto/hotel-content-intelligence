import { Injectable } from '@nestjs/common';
import { ScoringBreakdown, ThresholdConfig } from '@hotelier/common';

@Injectable()
export class ConfidenceScorerService {
  resolveAction(
    score: number,
    thresholds: ThresholdConfig,
  ): 'AUTO_MAP' | 'MANUAL_REVIEW' | 'REJECT' | 'CREATE_NEW' {
    if (score >= thresholds.autoMap) return 'AUTO_MAP';
    if (score >= thresholds.manualReview) return 'MANUAL_REVIEW';
    if (score >= thresholds.reject) return 'REJECT';
    return 'CREATE_NEW';
  }

  aggregateScores(
    parts: Partial<ScoringBreakdown>,
    weights: Record<string, number>,
  ): number {
    let total = 0;
    let weightSum = 0;

    for (const [key, weight] of Object.entries(weights)) {
      const value = parts[key as keyof ScoringBreakdown];
      if (typeof value === 'number') {
        total += value * weight;
        weightSum += weight;
      }
    }

    if (weightSum === 0) return 0;
    return Math.round(Math.min(100, total / weightSum));
  }
}
