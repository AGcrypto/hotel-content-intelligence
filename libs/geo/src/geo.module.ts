import { Module } from '@nestjs/common';
import { GeoDistanceService } from './services/geo-distance.service';
import { GeoHashService } from './services/geo-hash.service';

@Module({
  providers: [GeoDistanceService, GeoHashService],
  exports: [GeoDistanceService, GeoHashService],
})
export class GeoModule {}
