import { Injectable } from '@nestjs/common';
import { ContentProvider } from '@prisma/client';
import { IHotelProvider } from '../interfaces/hotel-provider.interface';
import { SletatProvider } from '../adapters/sletat/sletat.provider';
import { ExpediaProvider } from '../adapters/expedia/expedia.provider';

@Injectable()
export class ProviderRegistryService {
  private readonly providers = new Map<ContentProvider, IHotelProvider>();

  constructor(sletatProvider: SletatProvider, expediaProvider: ExpediaProvider) {
    this.register(sletatProvider);
    this.register(expediaProvider);
  }

  register(provider: IHotelProvider): void {
    this.providers.set(provider.provider, provider);
  }

  get(provider: ContentProvider): IHotelProvider {
    const p = this.providers.get(provider);
    if (!p) {
      throw new Error(`Provider adapter not registered: ${provider}`);
    }
    return p;
  }

  list(): ContentProvider[] {
    return [...this.providers.keys()];
  }
}
