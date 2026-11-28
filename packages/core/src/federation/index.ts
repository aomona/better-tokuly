/**
 * Federation (the account on Misskey, Mastodon and other servers) logic every
 * app shares: query keys and options, and why the switch is unavailable.
 * The screens stay in each app.
 */
import { federation } from "@tokuly/api";
import { type ClientSource, nextCursor } from "../query";

type Federation = ClientSource<typeof federation.FederationService>;

/** Query keys of federation. Everything starts with `["federation"]`. */
export const federationKeys = {
  all: ["federation"] as const,
  settings: ["federation", "settings"] as const,
  /** The caller's followers on other servers (infinite). */
  followers: ["federation", "followers"] as const,
};

/** Query options of federation. Each app adds `enabled` and its hooks around them. */
export const federationQueries = {
  settings: (client: Federation) => ({
    queryKey: federationKeys.settings,
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      client().getFederationSettings({}, { signal }),
  }),

  /** Followers on other servers, newest first. */
  followers: (client: Federation) => ({
    queryKey: federationKeys.followers,
    queryFn: ({ pageParam, signal }: { pageParam: string; signal: AbortSignal }) =>
      client().listRemoteFollowers({ page: { cursor: pageParam, limit: 30 } }, { signal }),
    initialPageParam: "",
    getNextPageParam: nextCursor,
  }),
};

/** The `federation` strings key that says why the switch cannot be turned on, if it cannot. */
export function unavailableText(
  reason: federation.FederationUnavailableReason | undefined,
): "unavailable.server" | "unavailable.minor" | undefined {
  switch (reason) {
    case federation.FederationUnavailableReason.SERVER:
      return "unavailable.server";
    case federation.FederationUnavailableReason.MINOR:
      return "unavailable.minor";
    default:
      return undefined;
  }
}
