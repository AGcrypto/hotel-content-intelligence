import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SletatProvider } from './adapters/sletat/sletat.provider';
import { ExpediaProvider } from './adapters/expedia/expedia.provider';
import { ProviderRegistryService } from './registry/provider-registry.service';

@Module({
  imports: [ConfigModule],
  providers: [SletatProvider, ExpediaProvider, ProviderRegistryService],
  exports: [ProviderRegistryService, SletatProvider, ExpediaProvider],
})
export class ProvidersModule {}
