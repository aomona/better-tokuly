import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Code, errorReason, geo, isApiError } from "@tokuly/api";
import {
  type FootprintView,
  footprintKeys,
  footprintQueries,
  importQueries,
  importRunning,
} from "@tokuly/core/footprints";
import { currentAccount, isActive } from "#/features/session/account";
import { api } from "#/lib/api";

/**
 * Footprints in the query cache. The keys, query options and the game's rules
 * are `@tokuly/core/footprints`; this file wires them to the phone's API
 * client. Every client is `api()` when called: whoever is signed in now.
 * Only the account's own numbers are read here, as the server returns them;
 * they live only in the query cache, which starts over with every switch.
 */
export const footprintClient = () => api().service(geo.FootprintService);
export const importClient = () => api().service(geo.ImportService);

/** How often an import being read is asked about. */
const IMPORT_POLL_MS = 2_000;

/** Strings of this area (`@tokuly/i18n`). */
export const NS = "footprints";

export function useFootprintStats(userId = "") {
  return useQuery(footprintQueries.stats(footprintClient, userId));
}

/** The uncovered H3 cells in one map view. Someone else's may be private: the caller decides what that means. */
export function useFootprintCells(userId: string, view: FootprintView, enabled = true) {
  return useQuery({
    queryKey: footprintKeys.cells(userId, view.box, view.zoom),
    queryFn: () =>
      footprintClient().getCells({
        userId,
        bounds: {
          southWest: { lat: view.box[0], lng: view.box[1] },
          northEast: { lat: view.box[2], lng: view.box[3] },
        },
        zoom: view.zoom,
      }),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    retry: false,
    enabled,
  });
}

export function useLeaderboard(regionId: string, scope: geo.LeaderboardScope) {
  return useQuery(footprintQueries.leaderboard(footprintClient, regionId, scope));
}

export function useRecap() {
  return useQuery(footprintQueries.recap(footprintClient));
}

/**
 * Marks the recap as seen, as the account that read it: the next one starts
 * from now. Sent only while that account is still the one signed in.
 */
export function useMarkRecapSeen() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const account = currentAccount();
      if (!account) return false;
      await footprintClient().getRecap({ markSeen: true });
      return isActive(account);
    },
    onSuccess: (active) => {
      if (active) void queryClient.invalidateQueries({ queryKey: footprintKeys.recap });
    },
  });
}

/** The account's imports of location history, asked again while one is being read. */
export function useImports() {
  return useQuery({
    ...importQueries.list(importClient),
    refetchInterval: (query) => (query.state.data?.some(importRunning) ? IMPORT_POLL_MS : false),
  });
}

/** The server would not show someone's footprints to this viewer (their sharing, a block…). */
export const footprintsWithheld = (error: unknown) =>
  errorReason(error) === "FOOTPRINTS_PRIVATE" ||
  (isApiError(error) && error.code === Code.PermissionDenied);

/** The person is not there (any more), or not for this viewer. */
export const personGone = (error: unknown) =>
  errorReason(error) === "USER_NOT_FOUND" || (isApiError(error) && error.code === Code.NotFound);
