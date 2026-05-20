import { Injectable } from '@nestjs/common';
import { transliterate } from 'transliteration';
import { HOTEL_STOP_WORDS } from '@hotelier/common';
import { NormalizationResult } from '../interfaces/normalization-result.interface';

@Injectable()
export class HotelNameNormalizerService {
  /**
   * Multi-stage hotel name normalization for deduplication & matching.
   * Pipeline: lowercase → unicode NFKC → transliteration → punctuation removal
   * → stop word removal → whitespace cleanup
   */
  normalize(name: string): NormalizationResult {
    const original = name.trim();
    let text = original.toLowerCase();

    text = text.normalize('NFKC');
    const transliterated = transliterate(text);
    text = transliterated;

    text = text.replace(/[''`]/g, "'");
    text = text.replace(/[^\p{L}\p{N}\s'-]/gu, ' ');
    text = text.replace(/\s+/g, ' ').trim();

    const tokens = text
      .split(/\s+/)
      .filter((t) => t.length > 0 && !HOTEL_STOP_WORDS.has(t));

    const normalized = tokens.join(' ');

    return {
      original,
      normalized,
      tokens,
      transliterated,
    };
  }

  /** Token-set similarity (Jaccard) for fuzzy matching */
  tokenSimilarity(a: string, b: string): number {
    const tokensA = new Set(this.normalize(a).tokens);
    const tokensB = new Set(this.normalize(b).tokens);
    if (tokensA.size === 0 && tokensB.size === 0) return 1;
    if (tokensA.size === 0 || tokensB.size === 0) return 0;

    let intersection = 0;
    for (const t of tokensA) {
      if (tokensB.has(t)) intersection++;
    }
    const union = new Set([...tokensA, ...tokensB]).size;
    return intersection / union;
  }

  /** Cosine similarity on character n-grams */
  cosineSimilarity(a: string, b: string): number {
    const normA = this.normalize(a).normalized;
    const normB = this.normalize(b).normalized;
    const vecA = this.ngramVector(normA, 2);
    const vecB = this.ngramVector(normB, 2);

    const keys = new Set([...Object.keys(vecA), ...Object.keys(vecB)]);
    let dot = 0;
    let magA = 0;
    let magB = 0;

    for (const k of keys) {
      const va = vecA[k] ?? 0;
      const vb = vecB[k] ?? 0;
      dot += va * vb;
      magA += va * va;
      magB += vb * vb;
    }

    if (magA === 0 || magB === 0) return 0;
    return dot / (Math.sqrt(magA) * Math.sqrt(magB));
  }

  private ngramVector(text: string, n: number): Record<string, number> {
    const vec: Record<string, number> = {};
    const padded = ` ${text} `;
    for (let i = 0; i <= padded.length - n; i++) {
      const gram = padded.slice(i, i + n);
      vec[gram] = (vec[gram] ?? 0) + 1;
    }
    return vec;
  }
}
