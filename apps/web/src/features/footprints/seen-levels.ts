import type { SeenLevels } from "@tokuly/core/footprints";
import { opaqueHash } from "@tokuly/core/places";
import { recordOf } from "@tokuly/core/stored";
import * as v from "valibot";
import { readDeviceMemory, writeDeviceMemory } from "#/lib/device-memory";

/**
 * The levels that were already celebrated, so a level-up is announced
 * once. Kept on this device per account; regions are fingerprints, not
 * their IDs, so the entry does not say where the account has been; and it
 * is removed on sign-out.
 */
const PREFIX = "tokuly.footprints.levels.";

/** What a region is remembered as for one account. */
export const regionMark = (userId: string, regionId: string): string =>
  opaqueHash(`${userId}|${regionId}`);

export function readSeenLevels(userId: string): SeenLevels | null {
  return readDeviceMemory(PREFIX + userId, SeenLevelsSchema) ?? null;
}

const SeenLevelsSchema = v.object({ explorer: v.number(), regions: recordOf(v.number()) });

export function writeSeenLevels(userId: string, seen: SeenLevels): void {
  writeDeviceMemory(PREFIX + userId, seen);
}
