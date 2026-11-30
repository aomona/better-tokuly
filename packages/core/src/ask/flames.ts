import type { InfiniteData, QueryClient } from "@tanstack/query-core";
import type { ask } from "@tokuly/api";
import type { ClientSource } from "../query";
import { askKeys } from "./keys";
import { PAGE_SIZE } from "./queries";

type Compliments = ClientSource<typeof ask.ComplimentService>;

/**
 * Flames, the same on every app: the compliment polls the viewer was picked
 * in (never by whom), how many, the friends picked most, and hints about a
 * flame's sender bought with coins.
 */
export const flameQueries = {
  /** The flames the viewer got, newest first, in pages. */
  flames: (client: Compliments) => ({
    queryKey: askKeys.flames,
    queryFn: ({ pageParam }: { pageParam: string }) =>
      client().listFlames({ page: { cursor: pageParam, limit: PAGE_SIZE } }),
    initialPageParam: "",
    getNextPageParam: (page: ask.ListFlamesResponse) =>
      page.page?.hasMore ? page.page.nextCursor : undefined,
  }),
  /** How many flames, this week, unseen, and the questions picked for most. */
  summary: (client: Compliments) => ({
    queryKey: askKeys.flameSummary,
    queryFn: async () => (await client().getFlameSummary({})).summary!,
    staleTime: 5 * 60_000,
  }),
  /** The friends with the most flames this week, the viewer among them. */
  top: (client: Compliments) => ({
    queryKey: askKeys.topFlames,
    queryFn: () => client().getTopFlames({}),
  }),
};

/** Puts a flame the server just answered with (a hint was bought) in place of the loaded one. */
export function rememberFlame(queryClient: QueryClient, flame: ask.Flame): void {
  queryClient.setQueryData<InfiniteData<ask.ListFlamesResponse, string>>(askKeys.flames, (data) =>
    data
      ? {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            flames: page.flames.map((known) => (known.id === flame.id ? flame : known)),
          })),
        }
      : data,
  );
}

/** How many coins a hint costs more than the viewer has; 0 when they can buy it. */
export function hintShortfall(coins: bigint, price: bigint): bigint {
  return coins < price ? price - coins : 0n;
}
