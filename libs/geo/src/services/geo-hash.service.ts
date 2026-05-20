import { Injectable } from '@nestjs/common';
import ngeohash from 'ngeohash';

@Injectable()
export class GeoHashService {
  encode(latitude: number, longitude: number, precision = 9): string {
    return ngeohash.encode(latitude, longitude, precision);
  }

  decode(geoHash: string): { latitude: number; longitude: number } {
    const [latitude, longitude] = ngeohash.decode(geoHash);
    return { latitude, longitude };
  }

  neighbors(geoHash: string): string[] {
    return ngeohash.neighbors(geoHash);
  }
}
