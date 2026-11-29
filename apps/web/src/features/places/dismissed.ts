import type { geo } from "@tokuly/api";
import { withDismissed } from "@tokuly/core/places";
import { listOf } from "@tokuly/core/stored";
import * as v from "valibot";
import { readDeviceMemory, writeDeviceMemory } from "#/lib/device-memory";

/**
 * Suggestions the person answered "not now". The server keeps suggesting a
 * spot until it is a place and has no way to be told otherwise, so the
 * answer is remembered on this device: per account, as fingerprints rather
 * than coordinates, and only for as long as the spot is still suggested.
 */
const PREFIX = "tokuly.places.dismissed.";

export function readDismissed(userId: string): string[] {
  return readDeviceMemory(PREFIX + userId, listOf(v.string())) ?? [];
}

/**
 * Remembers `suggestion` as put off. Marks of spots that are no longer
 * among `current` are dropped: once a spot stops being suggested there is
 * nothing left to remember about it.
 */
export function dismissSuggestion(
  userId: string,
  suggestion: geo.PlaceSuggestion,
  current: geo.PlaceSuggestion[],
): string[] {
  const next = withDismissed(userId, readDismissed(userId), suggestion, current);
  writeDeviceMemory(PREFIX + userId, next);
  return next;
}
