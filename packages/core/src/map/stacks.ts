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
  /**
   * The zoom at which it parts (fractional: the map's zoom, not supercluster's
   * whole level); `Infinity` when its pins are in the same place and never part.
   */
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
        // The level where supercluster parts it, at the same fraction above it as `zoom`: there the
        // radius is the one measured here. At the whole level the radius is 46 points again, which
        // can still hold the pins together.
        partsAt: partsAt > CLOSEST_ZOOM ? Number.POSITIVE_INFINITY : partsAt + (zoom - level),
      },
    ];
  });
}

export interface ScreenPin {
  id: string;
  /** Where the pin is drawn, in screen points. */
  x: number;
  y: number;
}

/** The zoom whose world is large enough to hold any screen: points are laid on it 1:1. */
const SCREEN_ZOOM = 12;
const SCREEN_WORLD = 512 * 2 ** SCREEN_ZOOM;

/**
 * The pins whose drawn markers overlap, by their screen points (a pitched
 * map draws the far side closer together than the ground is). The points
 * are laid 1:1 on the Web Mercator world of a fixed zoom, so supercluster
 * measures the same 46 points between them.
 */
export function screenStacks(pins: ScreenPin[]): string[][] {
  const lngOf = (x: number) => (x / SCREEN_WORLD) * 360 - 180;
  const latOf = (y: number) =>
    (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / SCREEN_WORLD))) * 180) / Math.PI;
  // Centred on the world, so no screen reaches its edges.
  const middle = SCREEN_WORLD / 2;
  return pinStacks(
    pins.map((pin) => ({ id: pin.id, lng: lngOf(middle + pin.x), lat: latOf(middle + pin.y) })),
    SCREEN_ZOOM,
  ).map((stack) => stack.ids);
}

/**
 * What tapping a stack does: up to `fanLimit` members fan out around it; a
 * bigger stack zooms in to where it parts, unless the map cannot zoom that
 * far (pins in the same place, or closer than the map's last zoom shows
 * apart): then it fans out too.
 */
export function openStack(
  stack: { count: number; partsAt: number },
  maxZoom: number,
  fanLimit: number,
): { kind: "fan" } | { kind: "zoom"; zoom: number } {
  if (stack.count <= fanLimit || !(stack.partsAt <= maxZoom)) return { kind: "fan" };
  return { kind: "zoom", zoom: stack.partsAt };
}
