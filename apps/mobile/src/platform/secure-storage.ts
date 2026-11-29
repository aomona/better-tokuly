import { parseJson } from "@tokuly/core/stored";
import * as SecureStore from "expo-secure-store";
import type * as v from "valibot";

/**
 * Small values in the platform's secure storage (Keychain, Keystore). Keys
 * may only hold letters, digits, `.`, `-` and `_`. Readable after the first
 * unlock, so the background location task can sign in while the phone is
 * locked in a pocket.
 */
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

export function readSecure(key: string): Promise<string | null> {
  return SecureStore.getItemAsync(key, OPTIONS);
}

export async function writeSecure(key: string, value: string | null): Promise<void> {
  if (value === null) await SecureStore.deleteItemAsync(key, OPTIONS);
  else await SecureStore.setItemAsync(key, value, OPTIONS);
}

/**
 * Read at once, without waiting: for what the app must know before any
 * module that talks to the server is set up (`#/lib/config`).
 */
export function readSecureNow(key: string): string | null {
  return SecureStore.getItem(key, OPTIONS);
}

/** A value written with `writeJson`, read back through `schema`; `fallback` when missing or not fitting. */
export async function readJson<const Schema extends v.GenericSchema>(
  key: string,
  schema: Schema,
  fallback: v.InferOutput<Schema>,
): Promise<v.InferOutput<Schema>> {
  return parseJson(schema, await readSecure(key)) ?? fallback;
}

export function writeJson(key: string, value: unknown): Promise<void> {
  return writeSecure(key, JSON.stringify(value));
}
