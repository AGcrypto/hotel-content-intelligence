import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from '@hotelier/database';
import { HotelSearchIndexerService } from './services/hotel-search-indexer.service';
import { HotelSearchService } from './services/hotel-search.service';
import { OpenSearchBootstrapService } from './services/opensearch-bootstrap.service';

@Module({
  imports: [ConfigModule, DatabaseModule],
  providers: [HotelSearchIndexerService, HotelSearchService, OpenSearchBootstrapService],
  exports: [HotelSearchIndexerService, HotelSearchService, OpenSearchBootstrapService],
})
export class SearchModule {}
