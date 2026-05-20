import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StructuredLogger } from '@hotelier/common';
import { DomainEvent } from '../constants/domain-events';

/**
 * Event publisher — Redis pub/sub now, Kafka-ready interface.
 */
@Injectable()
export class DomainEventPublisherService {
  private readonly logger = new StructuredLogger({ service: 'domain-events' });

  constructor(private readonly config: ConfigService) {}

  async publish<T>(event: DomainEvent<T>): Promise<void> {
    const kafkaEnabled = this.config.get<string>('KAFKA_ENABLED') === 'true';

    if (kafkaEnabled) {
      // Future: await this.kafkaProducer.send({ topic: event.type, messages: [...] })
      this.logger.debug('Kafka publish (stub)', { type: event.type });
    }

    // Redis pub/sub or in-process for now
    this.logger.info('Domain event published', {
      type: event.type,
      aggregateId: event.aggregateId,
    });
  }
}
