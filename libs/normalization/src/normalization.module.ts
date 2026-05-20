import { Module } from '@nestjs/common';
import { HotelNameNormalizerService } from './services/hotel-name-normalizer.service';
import { HotelEligibilityFilterService } from './services/hotel-eligibility-filter.service';
import { BrandNormalizerService } from './services/brand-normalizer.service';

@Module({
  providers: [
    HotelNameNormalizerService,
    HotelEligibilityFilterService,
    BrandNormalizerService,
  ],
  exports: [
    HotelNameNormalizerService,
    HotelEligibilityFilterService,
    BrandNormalizerService,
  ],
})
export class NormalizationModule {}
