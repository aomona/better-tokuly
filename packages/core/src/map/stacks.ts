import Supercluster from "supercluster";

/** Pins closer than this on screen are drawn as one stack, in MapLibre's points (512 per tile). */
export const STACK_POINTS = 46;
/** The closest zoom a map goes to; pins still stacked there are in the same place. */
const CLOSEST_ZOOM = 22;

export interface StackPin {
  id: string;
  lng: number;
  lat: number;
}

/** Pins that would cover each other, drawn as one stack. */
export interface PinStack {
  /** The members' IDs, sorted: the same stack keeps its key while the map moves. */
  ids: string[];
  /** Where the stack sits: the middle of its members. */
  lng: number;
  lat: number;
  /** The zoom at which it parts; `Infinity` when its pins are in the same place and never part. */
  partsAt: number;
}

/**
 * The pins that overlap at `zoom`, as supercluster stacks them (by distance on
 * the Web Mercator map, the same on web and mobile). A pin on its own is not
 * a stack.
 */
export function pinStacks(pins: StackPin[], zoom: number): PinStack[] {
  const level = Math.floor(zoom);
  const index = new Supercluster<{ id: string }>({
    // supercluster keeps one level per whole zoom. The map is shown 2^(zoom - level) times
    // larger than that level, so the radius there is that much smaller: 46 points on screen
    // at the zoom the map is at, not up to twice that just below the next whole zoom.
    radius: STACK_POINTS / 2 ** (zoom - level),
    extent: 512,
    maxZoom: CLOSEST_ZOOM,
    minPoints: 2,
  });
  index.load(
    pins.map((pin) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [pin.lng, pin.lat] },
      properties: { id: pin.id },
    })),
  );
  return index.getClusters([-180, -90, 180, 90], level).flatMap((feature) => {
    if (!("cluster" in feature.properties)) return [];
    const cluster = feature.properties.cluster_id;
    const [lng = 0, lat = 0] = feature.geometry.coordinates;
    const partsAt = index.getClusterExpansionZoom(cluster);
    return [
      {
        ids: index
          .getLeaves(cluster, Number.POSITIVE_INFINITY)
          .map((leaf) => leaf.properties.id)
          .sort(),
        lng,
        lat,
        partsAt: partsAt > CLOSEST_ZOOM ? Number.POSITIVE_INFINITY : partsAt,
      },
    ];
  });
}
