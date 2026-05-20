import { HotelNameNormalizerService } from './hotel-name-normalizer.service';

describe('HotelNameNormalizerService', () => {
  let service: HotelNameNormalizerService;

  beforeEach(() => {
    service = new HotelNameNormalizerService();
  });

  describe('normalize', () => {
    it('normalizes Hilton variants to equivalent token sets', () => {
      const a = service.normalize('Hilton Tashkent City');
      const b = service.normalize('Hilton Hotel Tashkent City');
      const c = service.normalize('Tashkent City Hilton');

      expect(a.normalized).toBe(b.normalized);
      expect(service.tokenSimilarity(a.normalized, c.normalized)).toBe(1);
      expect(a.tokens.sort()).toEqual(c.tokens.sort());
      expect(a.normalized).toContain('tashkent');
      expect(a.normalized).toContain('hilton');
    });

    it('removes stop words', () => {
      const result = service.normalize('Luxury Beach Resort & Spa Hotel');
      expect(result.tokens).not.toContain('hotel');
      expect(result.tokens).not.toContain('resort');
      expect(result.tokens).not.toContain('spa');
    });

    it('handles Cyrillic transliteration', () => {
      const result = service.normalize('Отель Rixos Premium');
      expect(result.transliterated).toBeDefined();
      expect(result.normalized.length).toBeGreaterThan(0);
    });

    it('handles Turkish characters', () => {
      const result = service.normalize('Çırağan Palace Kempinski');
      expect(result.normalized).toContain('ciragan');
    });

    it('removes punctuation', () => {
      const result = service.normalize("Jumeirah Beach Hotel — Dubai");
      expect(result.normalized).not.toMatch(/[—–]/);
    });
  });

  describe('tokenSimilarity', () => {
    it('returns 1 for identical normalized names', () => {
      expect(service.tokenSimilarity('Hilton Tashkent', 'Hilton Tashkent')).toBe(1);
    });

    it('returns high similarity for near duplicates', () => {
      const sim = service.tokenSimilarity(
        'Maxx Royal Belek Golf Resort',
        'Maxx Royal Belek Golf',
      );
      expect(sim).toBeGreaterThan(0.7);
    });
  });

  describe('cosineSimilarity', () => {
    it('detects similar hotel names', () => {
      const sim = service.cosineSimilarity(
        'Rixos Premium Belek',
        'Rixos Premium Belek Antalya',
      );
      expect(sim).toBeGreaterThan(0.5);
    });
  });
});
