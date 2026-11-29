import type { geo } from "@tokuly/api";
import { pinStacks } from "@tokuly/core/map";

/** Friends whose pins would cover each other at the current zoom, drawn as one stack. */
export interface Crowd {
  /** The members' IDs, sorted: the same crowd keeps its key while the map moves. */
  key: string;
  lng: number;
  lat: number;
  members: geo.FriendLocation[];
  /** The zoom at which the stack parts; `Infinity` for friends in the very same place. */
  partsAt: number;
}

/**
 * The pins that overlap at `zoom`, grouped (`pinStacks`, the web's stacks);
 * each stack sits in the middle of its members. `apart` (the friend whose
 * card is open) is never stacked.
 */
export function crowdsAt(pins: geo.FriendLocation[], zoom: number, apart?: string | null): Crowd[] {
  const byId = new Map(
    pins.flatMap((location) =>
      location.position && location.userId !== apart ? [[location.userId, location] as const] : [],
    ),
  );
  const stacks = pinStacks(
    [...byId.values()].map((location) => ({
      id: location.userId,
      lng: location.position?.lng ?? 0,
      lat: location.position?.lat ?? 0,
    })),
    zoom,
  );
  return stacks.map((stack) => ({
    key: stack.ids.join(","),
    lng: stack.lng,
    lat: stack.lat,
    members: stack.ids.flatMap((id) => byId.get(id) ?? []),
    partsAt: stack.partsAt,
  }));
}

/** `[west, south, east, north]` around a crowd, for the camera. */
export function boundsOf(crowd: Crowd): [number, number, number, number] {
  const lngs = crowd.members.map((member) => member.position?.lng ?? crowd.lng);
  const lats = crowd.members.map((member) => member.position?.lat ?? crowd.lat);
  return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
}
