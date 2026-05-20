import { Injectable } from '@nestjs/common';

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

@Injectable()
export class GeoDistanceService {
  /** Haversine distance in meters */
  distanceMeters(a: GeoPoint, b: GeoPoint): number {
    const R = 6371000;
    const lat1 = this.toRad(a.latitude);
    const lat2 = this.toRad(b.latitude);
    const dLat = this.toRad(b.latitude - a.latitude);
    const dLon = this.toRad(b.longitude - a.longitude);

    const sinDLat = Math.sin(dLat / 2);
    const sinDLon = Math.sin(dLon / 2);
    const h =
      sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
    return 2 * R * Math.asin(Math.sqrt(h));
  }

  isWithinRadius(
    a: GeoPoint,
    b: GeoPoint,
    radiusMeters: number,
  ): boolean {
    return this.distanceMeters(a, b) <= radiusMeters;
  }

  /** Score 0-100 based on distance (closer = higher) */
  proximityScore(a: GeoPoint, b: GeoPoint, maxRadiusMeters: number): number {
    const dist = this.distanceMeters(a, b);
    if (dist > maxRadiusMeters) return 0;
    return Math.round(100 * (1 - dist / maxRadiusMeters));
  }

  private toRad(deg: number): number {
    return (deg * Math.PI) / 180;
  }
}
