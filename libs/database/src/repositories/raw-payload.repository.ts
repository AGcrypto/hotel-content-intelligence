import { createHash } from 'crypto';
import { Injectable } from '@nestjs/common';
import { ContentProvider } from '@prisma/client';
import { PrismaService } from '../prisma.service';

@Injectable()
export class RawPayloadRepository {
  constructor(private readonly prisma: PrismaService) {}

  computeChecksum(payload: unknown): string {
    return createHash('sha256').update(JSON.stringify(payload)).digest('hex');
  }

  async storeImmutable(input: {
    provider: ContentProvider;
    externalHotelId: string;
    rawJson: unknown;
    supplierHotelId?: string;
    providerMetadata?: Record<string, unknown>;
  }) {
    const checksum = this.computeChecksum(input.rawJson);
    const latest = await this.prisma.supplierRawPayload.findFirst({
      where: {
        provider: input.provider,
        externalHotelId: input.externalHotelId,
      },
      orderBy: { payloadVersion: 'desc' },
    });

    if (latest?.checksum === checksum) {
      return latest;
    }

    const nextVersion = (latest?.payloadVersion ?? 0) + 1;

    return this.prisma.supplierRawPayload.create({
      data: {
        provider: input.provider,
        externalHotelId: input.externalHotelId,
        payloadVersion: nextVersion,
        rawJson: input.rawJson as object,
        checksum,
        supplierHotelId: input.supplierHotelId,
        providerMetadata: input.providerMetadata as object,
      },
    });
  }
}
