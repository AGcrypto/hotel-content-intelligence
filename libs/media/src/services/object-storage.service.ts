import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isMockStorageMode } from '@hotelier/common';
import { mkdir, writeFile } from 'fs/promises';
import { dirname, join } from 'path';
import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';

export interface UploadResult {
  storageKey: string;
  cdnUrl: string;
}

type StorageProvider = 'minio' | 's3' | 'r2';

@Injectable()
export class ObjectStorageService implements OnModuleInit {
  private client: S3Client | null = null;
  private bucket = 'hotelier-media';
  private readonly localMockRoot = join(process.cwd(), '.data', 'media');

  constructor(private readonly config: ConfigService) {}

  async onModuleInit(): Promise<void> {
    if (isMockStorageMode(this.config)) {
      await mkdir(this.localMockRoot, { recursive: true });
      return;
    }
    await this.ensureBucket();
  }

  async upload(key: string, buffer: Buffer, contentType: string): Promise<UploadResult> {
    if (isMockStorageMode(this.config)) {
      return this.uploadLocalMock(key, buffer);
    }

    const client = this.getClient();
    const storageKey = key;

    await client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: storageKey,
        Body: buffer,
        ContentType: contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );

    return {
      storageKey,
      cdnUrl: this.buildCdnUrl(storageKey),
    };
  }

  buildKey(masterHotelId: string, category: string, filename: string): string {
    return `hotels/${masterHotelId}/${category}/${filename}`;
  }

  private async uploadLocalMock(key: string, buffer: Buffer): Promise<UploadResult> {
    const filePath = join(this.localMockRoot, key);
    await mkdir(dirname(filePath), { recursive: true });
    await writeFile(filePath, buffer);
    return {
      storageKey: key,
      cdnUrl: `file://${filePath}`,
    };
  }

  private getClient(): S3Client {
    if (this.client) return this.client;

    const provider = this.config.get<StorageProvider>('STORAGE_PROVIDER', 'minio');
    this.bucket = this.config.get<string>('STORAGE_BUCKET', 'hotelier-media');

    const endpoint = this.config.get<string>('STORAGE_ENDPOINT');
    const region = this.config.get<string>('STORAGE_REGION', 'us-east-1');
    const accessKeyId = this.config.get<string>('STORAGE_ACCESS_KEY', '');
    const secretAccessKey = this.config.get<string>('STORAGE_SECRET_KEY', '');

    this.client = new S3Client({
      region,
      endpoint: endpoint || undefined,
      forcePathStyle: provider === 'minio',
      credentials:
        accessKeyId && secretAccessKey
          ? { accessKeyId, secretAccessKey }
          : undefined,
    });

    return this.client;
  }

  private buildCdnUrl(storageKey: string): string {
    const cdnBase = this.config.get<string>('STORAGE_CDN_BASE_URL');
    if (cdnBase) {
      return `${cdnBase.replace(/\/$/, '')}/${storageKey}`;
    }
    const endpoint = this.config.get<string>('STORAGE_ENDPOINT', 'http://localhost:9000');
    return `${endpoint.replace(/\/$/, '')}/${this.bucket}/${storageKey}`;
  }

  private async ensureBucket(): Promise<void> {
    const endpoint = this.config.get<string>('STORAGE_ENDPOINT');
    if (!endpoint) return;

    try {
      const client = this.getClient();
      await client.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      try {
        const client = this.getClient();
        await client.send(new CreateBucketCommand({ Bucket: this.bucket }));
      } catch {
        // Non-fatal at startup
      }
    }
  }
}
