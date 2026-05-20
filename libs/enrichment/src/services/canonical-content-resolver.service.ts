import { Injectable } from '@nestjs/common';
import { ContentProvider, DataConfidence } from '@prisma/client';
import { PrismaService } from '@hotelier/database';
import { EnrichmentFieldResult } from '../interfaces/enrichment-source.interface';

/**
 * Resolves canonical field values using source_priority and source_reliability_score.
 * Verified supplier data always beats AI-generated content.
 */
@Injectable()
export class CanonicalContentResolverService {
  constructor(private readonly prisma: PrismaService) {}

  async resolveField(
    masterHotelId: string,
    fieldName: string,
    candidates: EnrichmentFieldResult[],
  ): Promise<EnrichmentFieldResult | null> {
    if (candidates.length === 0) return null;

    const sorted = [...candidates].sort((a, b) => {
      if (a.confidence === 'AI_GENERATED' && b.confidence !== 'AI_GENERATED') return 1;
      if (b.confidence === 'AI_GENERATED' && a.confidence !== 'AI_GENERATED') return -1;
      if (a.sourcePriority !== b.sourcePriority) return a.sourcePriority - b.sourcePriority;
      return b.reliabilityScore - a.reliabilityScore;
    });

    const winner = sorted[0];
    await this.prisma.canonicalFieldAttribution.upsert({
      where: {
        masterHotelId_fieldName: { masterHotelId, fieldName },
      },
      create: {
        masterHotelId,
        fieldName,
        fieldValue: winner.value as object,
        source: winner.source,
        sourcePriority: winner.sourcePriority,
        reliabilityScore: winner.reliabilityScore,
        confidence: this.mapConfidence(winner.confidence),
      },
      update: {
        previousValue: undefined,
        fieldValue: winner.value as object,
        source: winner.source,
        sourcePriority: winner.sourcePriority,
        reliabilityScore: winner.reliabilityScore,
        confidence: this.mapConfidence(winner.confidence),
        version: { increment: 1 },
        changedAt: new Date(),
      },
    });

    return winner;
  }

  private mapConfidence(c: EnrichmentFieldResult['confidence']): DataConfidence {
    const map: Record<EnrichmentFieldResult['confidence'], DataConfidence> = {
      VERIFIED: DataConfidence.VERIFIED,
      HIGH: DataConfidence.HIGH,
      MEDIUM: DataConfidence.MEDIUM,
      LOW: DataConfidence.LOW,
      AI_GENERATED: DataConfidence.AI_GENERATED,
    };
    return map[c];
  }
}
