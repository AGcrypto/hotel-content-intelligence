declare module 'ngeohash' {
  export function encode(latitude: number, longitude: number, precision?: number): string;
  export function decode(geoHash: string): [number, number];
  export function neighbors(geoHash: string): string[];
}
