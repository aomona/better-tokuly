import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { geo } from "@tokuly/api";
import { historyQueries } from "@tokuly/core/history";
import { type LatLng, placeKeys, placeQueries, withDismissed } from "@tokuly/core/places";
import { currentAccount, isActive } from "#/features/session/account";
import { api } from "#/lib/api";
import {
  askForegroundAccess,
  positionSoon,
  RECENT_FIX_MS,
  readLocationAccess,
} from "#/platform/location";

/**
 * Places in the query cache. The keys, query options and rules are
 * `@tokuly/core/places`; this file wires them to the phone's API client.
 * Every client is `api()` when called: whoever is signed in now. Everything
 * is the caller's view as the server returns it; it lives only in the query
 * cache (nothing stored on the device, nothing logged), which starts over
 * with every account switch.
 */
export const placeClient = () => api().service(geo.PlaceService);
export const historyClient = () => api().service(geo.HistoryService);

/** Strings of this area (`@tokuly/i18n`). */
export const NS = "places";

/**
 * One write as the account signed in now (`send` is called at once, before
 * any await). Its answer — or its refusal — belongs to that account: once
 * another one took over it is `undefined`, so nothing of it is shown under
 * the next account (README, "Accounts").
 */
export async function asAccount<T>(send: () => Promise<T>): Promise<T | undefined> {
  const account = currentAccount();
  if (!account) return undefined;
  try {
    const answer = await send();
    return isActive(account) ? answer : undefined;
  } catch (error) {
    if (isActive(account)) throw error;
    return undefined;
  }
}

export function useMyPlaces() {
  return useQuery(placeQueries.mine(placeClient));
}

export function useSuggestions() {
  return useQuery(placeQueries.suggestions(placeClient));
}

export function useSavedPlaces() {
  return useInfiniteQuery(placeQueries.saved(placeClient));
}

/** A place as the caller may see it (nothing asked without an ID). */
export function usePlace(placeId: string) {
  return useQuery({ ...placeQueries.place(placeClient, placeId), enabled: placeId !== "" });
}

/** The caller's own last visits to a place. */
export function usePlaceVisits(placeId: string, enabled: boolean) {
  return useInfiniteQuery({
    ...historyQueries.visits(historyClient, null, null, placeId),
    enabled,
  });
}

/** Places and spots by name (no position is sent: the phone's location stays out of the search). */
export function usePlaceSearch(query: string) {
  return useQuery({
    queryKey: placeKeys.search(query, null),
    queryFn: () => placeClient().searchPlaces({ query, limit: 20 }),
    enabled: query !== "",
    staleTime: 60_000,
  });
}

/**
 * Suggestions put off ("あとで"), as fingerprints. Kept in the query cache
 * only: they go with the account at the next switch and never reach the
 * device's storage, so nothing on the phone says where an account has been.
 */
const DISMISSED_KEY = ["places-dismissed"] as const;

export function useDismissed(userId: string) {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: DISMISSED_KEY,
    queryFn: () => [] as string[],
    initialData: [] as string[],
    staleTime: Number.POSITIVE_INFINITY,
    // Kept while the account is signed in, also while the list is off screen.
    gcTime: Number.POSITIVE_INFINITY,
  });
  const dismiss = (suggestion: geo.PlaceSuggestion, current: geo.PlaceSuggestion[]) =>
    queryClient.setQueryData<string[]>(DISMISSED_KEY, (marks = []) =>
      withDismissed(userId, marks, suggestion, current),
    );
  return { dismissed: data, dismiss };
}

/**
 * Where the phone is, for a new place's pin or a check-in "here" (the
 * permission is asked for if it never was); `null` when the phone cannot
 * or may not tell. Nothing sends it anywhere by itself.
 */
export async function devicePosition(): Promise<DevicePosition | null> {
  let access = await readLocationAccess();
  if (access.foreground === "undetermined") access = await askForegroundAccess();
  if (access.foreground !== "granted" || !access.servicesEnabled) return null;
  const fix = await positionSoon();
  return fix ? { lat: fix.lat, lng: fix.lng, at: fix.recordedAt } : null;
}

/** Where the phone was, and when (ms) the fix was taken. */
export interface DevicePosition extends LatLng {
  at: number;
}

/** Whether a position still stands for where the phone is now (`RECENT_FIX_MS`). */
export const isRecent = (position: DevicePosition | null | undefined, now = Date.now()) =>
  Boolean(position && now - position.at <= RECENT_FIX_MS);

/**
 * The phone's position (`devicePosition`). `everyMs` asks again that often
 * while the screen is open: a screen that acts on "here" keeps it recent.
 */
export function useDevicePosition(enabled = true, everyMs?: number) {
  return useQuery({
    queryKey: ["geo", "device-position"],
    queryFn: devicePosition,
    enabled,
    staleTime: 30_000,
    refetchInterval: everyMs,
    retry: false,
  });
}
