import { Injectable } from '@nestjs/common';
import {
  MatchCandidate,
  ScoringBreakdown,
  SupplierMatchInput,
} from '@hotelier/common';

/**
 * Level 3 semantic matching — pluggable embedding provider.
 * Default implementation uses token overlap proxy until embedding API is wired.
 */
@Injectable()
export class SemanticMatcherService {
  async findBestMatch(
    supplier: SupplierMatchInput,
    candidates: MatchCandidate[],
  ): Promise<{ candidate: MatchCandidate; breakdown: ScoringBreakdown } | null> {
    let best: { candidate: MatchCandidate; breakdown: ScoringBreakdown } | null =
      null;

    for (const candidate of candidates) {
      const semantic = await this.computeSemanticScore(supplier.name, candidate.canonicalName);
      const breakdown: ScoringBreakdown = {
        semantic,
        total: semantic,
        level: 'SEMANTIC',
      };
      if (!best || breakdown.total > best.breakdown.total) {
        best = { candidate, breakdown };
      }
    }

    return best;
  }

  /**
   * Placeholder for sentence-transformer / multilingual embedding API.
   * Returns token-overlap proxy — replace with real embeddings in production.
   */
  async computeSemanticScore(nameA: string, nameB: string): Promise<number> {
    const tokensA = new Set(nameA.toLowerCase().split(/\s+/));
    const tokensB = new Set(nameB.toLowerCase().split(/\s+/));
    let intersection = 0;
    for (const t of tokensA) {
      if (tokensB.has(t)) intersection++;
    }
    const union = new Set([...tokensA, ...tokensB]).size;
    return union > 0 ? Math.round((intersection / union) * 100) : 0;
  }
}
