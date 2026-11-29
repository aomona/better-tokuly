import { decode, encode } from "@googlemaps/polyline-codec";

/**
 * The `[lat, lng]` points of a Google encoded polyline (precision 5), by
 * @googlemaps/polyline-codec. The encoding is canonical, so a string that
 * does not come out again as itself was cut off: its last, incomplete point
 * is left out, never read as a place.
 */
export function polylinePoints(encoded: string): [number, number][] {
  if (!encoded) return [];
  const points = decode(encoded, 5) as [number, number][];
  return encode(points, 5) === encoded ? points : points.slice(0, -1);
}
