import { readStorage } from "@tokuly/core/stored";
import type * as v from "valibot";

/**
 * Small things the app remembers on this device about what a person has
 * already seen or put off (a suggestion dismissed, a level celebrated).
 * They are about where someone has been, so they follow three rules: one
 * entry per account (the key ends in the user ID), no coordinates or region
 * names in them (only short hashes: `opaqueHash` of `@tokuly/core/places`),
 * and nothing left behind on sign-out (`#/seams/sign-out`).
 */

export function readDeviceMemory<const Schema extends v.GenericSchema>(
  key: string,
  schema: Schema,
): v.InferOutput<Schema> | undefined {
  return readStorage(() => window.localStorage, key, schema);
}

export function writeDeviceMemory(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or a full store: this is a convenience, not a promise.
  }
}
