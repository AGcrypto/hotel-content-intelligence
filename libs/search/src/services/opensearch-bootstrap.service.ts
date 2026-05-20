import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from '@elastic/elasticsearch';
import { StructuredLogger } from '@hotelier/common';

@Injectable()
export class OpenSearchBootstrapService implements OnModuleInit {
  private readonly logger = new StructuredLogger({ service: 'opensearch-bootstrap' });
  private client: Client | null = null;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.ensureIndex();
    } catch (err) {
      this.logger.warn('OpenSearch bootstrap skipped', {
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  async ensureIndex(): Promise<void> {
    const index = this.config.get<string>('OPENSEARCH_INDEX', 'hotels');
    const client = this.getClient();

    const exists = await client.indices.exists({ index });
    if (exists) return;

    await client.indices.create({
      index,
      body: {
        settings: {
          number_of_shards: 1,
          number_of_replicas: 0,
          analysis: {
            analyzer: {
              hotel_name: {
                type: 'custom',
                tokenizer: 'standard',
                filter: ['lowercase', 'asciifolding'],
              },
            },
          },
        },
        mappings: {
          properties: {
            id: { type: 'keyword' },
            canonicalName: {
              type: 'text',
              analyzer: 'hotel_name',
              fields: { keyword: { type: 'keyword' } },
            },
            normalizedName: { type: 'text', analyzer: 'hotel_name' },
            aliases: { type: 'text', analyzer: 'hotel_name' },
            countryCode: { type: 'keyword' },
            cityName: { type: 'keyword' },
            resortDistrict: { type: 'keyword' },
            location: { type: 'geo_point' },
            starRating: { type: 'integer' },
            tags: { type: 'keyword' },
            isBeachfront: { type: 'boolean' },
            hasPrivateBeach: { type: 'boolean' },
            isAdultsOnly: { type: 'boolean' },
            isUltraAllInclusive: { type: 'boolean' },
            hasWaterpark: { type: 'boolean' },
            hasOverwaterVillas: { type: 'boolean' },
            qualityScore: { type: 'float' },
            descriptions: { type: 'object', enabled: false },
          },
        },
      },
    });

    this.logger.info('Created OpenSearch index', { index });
  }

  private getClient(): Client {
    if (!this.client) {
      this.client = new Client({
        node: this.config.get<string>('OPENSEARCH_NODE', 'http://localhost:9200'),
      });
    }
    return this.client;
  }
}
