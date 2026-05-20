import { HotelEligibilityFilterService } from './hotel-eligibility-filter.service';

describe('HotelEligibilityFilterService', () => {
  let service: HotelEligibilityFilterService;

  beforeEach(() => {
    service = new HotelEligibilityFilterService();
  });

  it('accepts 5-star hotel in Turkey', () => {
    const result = service.evaluate({
      starRating: 5,
      countryCode: 'TR',
      name: 'Rixos Premium Belek',
    });
    expect(result.eligible).toBe(true);
    expect(result.reasons).toHaveLength(0);
  });

  it('rejects 3-star hotel', () => {
    const result = service.evaluate({ starRating: 3, countryCode: 'TR' });
    expect(result.eligible).toBe(false);
    expect(result.reasons).toContain('star_rating_3_not_allowed');
  });

  it('rejects Russia inventory', () => {
    const result = service.evaluate({ starRating: 5, countryCode: 'RU' });
    expect(result.eligible).toBe(false);
    expect(result.reasons).toContain('country_RU_excluded');
  });

  it('rejects hostel property type', () => {
    const result = service.evaluate({
      starRating: 4,
      countryCode: 'TH',
      propertyType: 'hostel',
    });
    expect(result.eligible).toBe(false);
  });

  it('flags non-priority country', () => {
    const result = service.evaluate({ starRating: 5, countryCode: 'DE' });
    expect(result.eligible).toBe(false);
    expect(result.reasons).toContain('country_DE_not_priority');
  });
});
