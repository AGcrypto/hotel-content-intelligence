import { HotelTaxonomyService } from './hotel-taxonomy.service';
import { SEARCH_FILTER_TAGS } from '@hotelier/common';

describe('HotelTaxonomyService', () => {
  it('applies resort tags from master hotel flags and amenities', async () => {
    const upsert = jest.fn().mockResolvedValue({});
    const prisma = {
      masterHotel: {
        findUniqueOrThrow: jest.fn().mockResolvedValue({
          id: 'm-1',
          canonicalName: 'Rixos Premium Belek',
          isBeachfront: true,
          hasPrivateBeach: false,
          isAdultsOnly: false,
          isUltraAllInclusive: true,
          hasWaterpark: false,
          hasOverwaterVillas: false,
          amenities: [{ amenityName: 'spa' }, { amenityName: 'kids club' }],
          beachInfo: { snorkelingSuitable: true },
          resortInfra: { hasKidsClub: true },
        }),
      },
      hotelTag: { upsert },
    };

    const service = new HotelTaxonomyService(prisma as never);
    const count = await service.applyTagsFromContent('m-1');

    expect(count).toBeGreaterThan(0);
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          masterHotelId_tagCode: {
            masterHotelId: 'm-1',
            tagCode: SEARCH_FILTER_TAGS.BEACHFRONT,
          },
        },
      }),
    );
  });
});
