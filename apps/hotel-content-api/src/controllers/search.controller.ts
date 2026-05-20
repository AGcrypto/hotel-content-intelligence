import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { HotelSearchService } from '@hotelier/search';

@ApiTags('search')
@Controller('api/v1/search')
export class SearchController {
  constructor(private readonly searchService: HotelSearchService) {}

  @Get('hotels')
  @ApiOperation({ summary: 'Search hotels with resort filters' })
  async search(
    @Query('q') query?: string,
    @Query('countryCode') countryCode?: string,
    @Query('beachfront') beachfront?: string,
    @Query('privateBeach') privateBeach?: string,
    @Query('adultsOnly') adultsOnly?: string,
    @Query('ultraAllInclusive') ultraAllInclusive?: string,
    @Query('waterpark') waterpark?: string,
    @Query('overwaterVillas') overwaterVillas?: string,
    @Query('lat') lat?: string,
    @Query('lon') lon?: string,
    @Query('radiusKm') radiusKm?: string,
    @Query('from') from?: string,
    @Query('size') size?: string,
  ) {
    return this.searchService.search({
      query,
      countryCode,
      lat: lat ? Number(lat) : undefined,
      lon: lon ? Number(lon) : undefined,
      radiusKm: radiusKm ? Number(radiusKm) : undefined,
      filters: {
        beachfront: beachfront === 'true',
        privateBeach: privateBeach === 'true',
        adultsOnly: adultsOnly === 'true',
        ultraAllInclusive: ultraAllInclusive === 'true',
        waterpark: waterpark === 'true',
        overwaterVillas: overwaterVillas === 'true',
      },
      from: from ? Number(from) : 0,
      size: size ? Number(size) : 20,
    });
  }
}
