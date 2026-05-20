import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DomainEventPublisherService } from './services/domain-event-publisher.service';

@Module({
  imports: [ConfigModule],
  providers: [DomainEventPublisherService],
  exports: [DomainEventPublisherService],
})
export class EventsModule {}
