/**
 * The few GeoJSON shapes the apps draw, spelled out (the full GeoJSON
 * typings are not a dependency). Each app hands them to its own map view.
 */

/** A ring of `[lng, lat]` positions. */
export type GeoRing = [number, number][];

export type GeoGeometry =
  | { type: "Polygon"; coordinates: GeoRing[] }
  | { type: "MultiPolygon"; coordinates: GeoRing[][] }
  | { type: "LineString"; coordinates: GeoRing };

export interface GeoFeature<G extends GeoGeometry = GeoGeometry> {
  type: "Feature";
  properties: Record<string, unknown>;
  geometry: G;
}

export interface GeoFeatures<G extends GeoGeometry = GeoGeometry> {
  type: "FeatureCollection";
  features: GeoFeature<G>[];
}
