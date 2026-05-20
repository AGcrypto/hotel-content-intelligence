import { PerceptualHashService } from './perceptual-hash.service';

describe('PerceptualHashService', () => {
  let service: PerceptualHashService;

  beforeEach(() => {
    service = new PerceptualHashService();
  });

  it('generates consistent hash for same buffer', async () => {
    const buffer = Buffer.alloc(1024, 128);
    const hash1 = await service.computeFromBuffer(buffer);
    const hash2 = await service.computeFromBuffer(buffer);
    expect(hash1).toBe(hash2);
  });

  it('detects duplicate images by hamming distance', async () => {
    const buffer = Buffer.alloc(1024, 128);
    const hash = await service.computeFromBuffer(buffer);
    expect(service.isDuplicate(hash, hash)).toBe(true);
  });

  it('computes content hash', () => {
    const buffer = Buffer.from('test-image-data');
    const hash = service.contentHash(buffer);
    expect(hash).toHaveLength(64);
  });
});
