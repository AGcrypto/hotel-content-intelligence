import { GeoDistanceService } from './geo-distance.service';

describe('GeoDistanceService', () => {
  let service: GeoDistanceService;

  beforeEach(() => {
    service = new GeoDistanceService();
  });

  it('calculates distance between Dubai hotels accurately', () => {
    const burj = { latitude: 25.1972, longitude: 55.2744 };
    const palm = { latitude: 25.1124, longitude: 55.1390 };
    const dist = service.distanceMeters(burj, palm);
    expect(dist).toBeGreaterThan(10000);
    expect(dist).toBeLessThan(25000);
  });

  it('returns high proximity score for same location', () => {
    const point = { latitude: 36.8969, longitude: 30.7133 };
    const score = service.proximityScore(point, point, 500);
    expect(score).toBe(100);
  });

  it('returns 0 score beyond radius', () => {
    const a = { latitude: 36.8969, longitude: 30.7133 };
    const b = { latitude: 25.1972, longitude: 55.2744 };
    const score = service.proximityScore(a, b, 500);
    expect(score).toBe(0);
  });
});
