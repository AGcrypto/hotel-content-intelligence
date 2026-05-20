export interface NormalizationResult {
  original: string;
  normalized: string;
  tokens: string[];
  transliterated: string;
  language?: string;
}

export interface EligibilityResult {
  eligible: boolean;
  reasons: string[];
}
