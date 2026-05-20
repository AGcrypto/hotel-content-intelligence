import { Injectable } from '@nestjs/common';
import { ContentProvider } from '@prisma/client';
import { SEARCH_FILTER_TAGS } from '@hotelier/common';
import { PrismaService } from '@hotelier/database';

const AMENITY_TAG_RULES: Array<{ pattern: RegExp; tagCode: string; tagName: string }> = [
  { pattern: /beachfront|first.?line/i, tagCode: SEARCH_FILTER_TAGS.BEACHFRONT, tagName: 'Beachfront' },
  { pattern: /private.?beach/i, tagCode: SEARCH_FILTER_TAGS.PRIVATE_BEACH, tagName: 'Private Beach' },
  { pattern: /adults?.only/i, tagCode: SEARCH_FILTER_TAGS.ADULTS_ONLY, tagName: 'Adults Only' },
  { pattern: /ultra.?all.?inclusive/i, tagCode: SEARCH_FILTER_TAGS.ULTRA_ALL_INCLUSIVE, tagName: 'Ultra All Inclusive' },
  { pattern: /waterpark|water.?park/i, tagCode: SEARCH_FILTER_TAGS.WATERPARK, tagName: 'Waterpark' },
  { pattern: /kids?.club|family/i, tagCode: SEARCH_FILTER_TAGS.FAMILY_RESORT, tagName: 'Family Resort' },
  { pattern: /snorkel|reef/i, tagCode: SEARCH_FILTER_TAGS.REEF_SNORKELING, tagName: 'Reef Snorkeling' },
  { pattern: /white.?sand/i, tagCode: SEARCH_FILTER_TAGS.WHITE_SAND_BEACH, tagName: 'White Sand Beach' },
  { pattern: /villa/i, tagCode: SEARCH_FILTER_TAGS.VILLAS, tagName: 'Villas' },
  { pattern: /overwater/i, tagCode: SEARCH_FILTER_TAGS.OVERWATER_VILLAS, tagName: 'Overwater Villas' },
  { pattern: /spa|wellness/i, tagCode: SEARCH_FILTER_TAGS.SPA_RESORT, tagName: 'Spa Resort' },
  { pattern: /diving|dive/i, tagCode: SEARCH_FILTER_TAGS.DIVING_RESORT, tagName: 'Diving Resort' },
  { pattern: /luxury|premium|5.?star/i, tagCode: SEARCH_FILTER_TAGS.LUXURY_RESORT, tagName: 'Luxury Resort' },
];

@Injectable()
export class HotelTaxonomyService {
  constructor(private readonly prisma: PrismaService) {}

  async applyTagsFromContent(masterHotelId: string): Promise<number> {
    const hotel = await this.prisma.masterHotel.findUniqueOrThrow({
      where: { id: masterHotelId },
      include: { amenities: true, beachInfo: true, resortInfra: true },
    });

    const textBlob = [
      hotel.canonicalName,
      ...hotel.amenities.map((a) => a.amenityName),
    ].join(' ');

    const tagCodes = new Set<string>();

    for (const rule of AMENITY_TAG_RULES) {
      if (rule.pattern.test(textBlob)) tagCodes.add(rule.tagCode);
    }

    if (hotel.isBeachfront) tagCodes.add(SEARCH_FILTER_TAGS.BEACHFRONT);
    if (hotel.hasPrivateBeach) tagCodes.add(SEARCH_FILTER_TAGS.PRIVATE_BEACH);
    if (hotel.isAdultsOnly) tagCodes.add(SEARCH_FILTER_TAGS.ADULTS_ONLY);
    if (hotel.isUltraAllInclusive) tagCodes.add(SEARCH_FILTER_TAGS.ULTRA_ALL_INCLUSIVE);
    if (hotel.hasWaterpark) tagCodes.add(SEARCH_FILTER_TAGS.WATERPARK);
    if (hotel.hasOverwaterVillas) tagCodes.add(SEARCH_FILTER_TAGS.OVERWATER_VILLAS);
    if (hotel.beachInfo?.snorkelingSuitable) tagCodes.add(SEARCH_FILTER_TAGS.REEF_SNORKELING);
    if (hotel.resortInfra?.hasKidsClub) tagCodes.add(SEARCH_FILTER_TAGS.FAMILY_RESORT);

    let applied = 0;
    for (const tagCode of tagCodes) {
      const rule = AMENITY_TAG_RULES.find((r) => r.tagCode === tagCode);
      await this.prisma.hotelTag.upsert({
        where: { masterHotelId_tagCode: { masterHotelId, tagCode } },
        create: {
          masterHotelId,
          tagCode,
          tagName: rule?.tagName ?? tagCode,
          source: ContentProvider.INTERNAL,
        },
        update: { tagName: rule?.tagName ?? tagCode },
      });
      applied++;
    }

    return applied;
  }
}
