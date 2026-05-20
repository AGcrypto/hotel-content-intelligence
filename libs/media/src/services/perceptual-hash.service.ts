import { createHash } from 'crypto';
import { Injectable } from '@nestjs/common';

/**
 * Perceptual hash (pHash) implementation using average hash (aHash) variant.
 * Production: replace with sharp-based DCT pHash for higher accuracy.
 */
@Injectable()
export class PerceptualHashService {
  private readonly hashSize = 8;

  /** Compute 64-bit perceptual hash as hex string from image buffer */
  async computeFromBuffer(buffer: Buffer): Promise<string> {
    const size = this.hashSize * this.hashSize;
    const pixels = this.downsample(buffer, this.hashSize, this.hashSize);
    const avg = pixels.reduce((a, b) => a + b, 0) / pixels.length;

    let bits = '';
    for (const pixel of pixels) {
      bits += pixel >= avg ? '1' : '0';
    }

    let hex = '';
    for (let i = 0; i < bits.length; i += 4) {
      hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
    }
    return hex;
  }

  /** Hamming distance between two perceptual hashes (lower = more similar) */
  hammingDistance(hashA: string, hashB: string): number {
    if (hashA.length !== hashB.length) return Infinity;
    let distance = 0;
    for (let i = 0; i < hashA.length; i++) {
      const a = parseInt(hashA[i], 16);
      const b = parseInt(hashB[i], 16);
      let xor = a ^ b;
      while (xor > 0) {
        distance += xor & 1;
        xor >>= 1;
      }
    }
    return distance;
  }

  isDuplicate(hashA: string, hashB: string, threshold = 5): boolean {
    return this.hammingDistance(hashA, hashB) <= threshold;
  }

  contentHash(buffer: Buffer): string {
    return createHash('sha256').update(buffer).digest('hex');
  }

  private downsample(buffer: Buffer, width: number, height: number): number[] {
    const pixels: number[] = [];
    const step = Math.max(1, Math.floor(buffer.length / (width * height)));
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * step;
        pixels.push(buffer[idx] ?? 0);
      }
    }
    return pixels;
  }
}
