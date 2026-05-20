import { Injectable } from '@nestjs/common';

export interface ImageQualityInput {
  width: number;
  height: number;
  fileSizeBytes: number;
  format?: string;
}

export interface ImageQualityResult {
  score: number;
  factors: {
    resolution: number;
    aspectRatio: number;
    fileSize: number;
    format: number;
  };
}

@Injectable()
export class ImageQualityScorerService {
  score(input: ImageQualityInput): ImageQualityResult {
    const resolution = this.scoreResolution(input.width, input.height);
    const aspectRatio = this.scoreAspectRatio(input.width, input.height);
    const fileSize = this.scoreFileSize(input.fileSizeBytes, input.width, input.height);
    const format = this.scoreFormat(input.format);

    const score = Math.round(
      resolution * 0.4 + aspectRatio * 0.2 + fileSize * 0.2 + format * 0.2,
    );

    return {
      score: Math.min(100, score),
      factors: { resolution, aspectRatio, fileSize, format },
    };
  }

  private scoreResolution(width: number, height: number): number {
    const pixels = width * height;
    if (pixels >= 2073600) return 100; // 1920x1080+
    if (pixels >= 921600) return 80; // 1280x720
    if (pixels >= 307200) return 50;
    return 20;
  }

  private scoreAspectRatio(width: number, height: number): number {
    const ratio = width / height;
    if (ratio >= 1.5 && ratio <= 1.85) return 100; // landscape hero
    if (ratio >= 1.3 && ratio <= 2.0) return 80;
    return 50;
  }

  private scoreFileSize(bytes: number, width: number, height: number): number {
    const bpp = bytes / (width * height);
    if (bpp >= 0.5 && bpp <= 3) return 100;
    if (bpp >= 0.2) return 70;
    return 30;
  }

  private scoreFormat(format?: string): number {
    const f = format?.toLowerCase();
    if (f === 'webp' || f === 'jpeg' || f === 'jpg') return 100;
    if (f === 'png') return 80;
    return 50;
  }
}
