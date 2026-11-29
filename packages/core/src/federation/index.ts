/**
 * Federation (the account on Misskey, Mastodon and other servers) logic every
 * app shares: query keys and options, why the switch is unavailable, what an
 * address looks like and where the caller stands with an account elsewhere.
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
  /** The accounts on other servers the caller follows (infinite). */
  following: ["federation", "following"] as const,
  /** The servers the caller hides (infinite). */
  hiddenServers: ["federation", "hidden-servers"] as const,
  /** One account elsewhere, by address or actor URL. */
  account: (address: string) => ["federation", "account", address] as const,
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

  /** The accounts on other servers the caller follows, newest first. */
  following: (client: Federation) => ({
    queryKey: federationKeys.following,
    queryFn: ({ pageParam, signal }: { pageParam: string; signal: AbortSignal }) =>
      client().listRemoteFollowing({ page: { cursor: pageParam, limit: 30 } }, { signal }),
    initialPageParam: "",
    getNextPageParam: nextCursor,
  }),

  /** The servers the caller hides, most recently hidden first. */
  hiddenServers: (client: Federation) => ({
    queryKey: federationKeys.hiddenServers,
    queryFn: ({ pageParam, signal }: { pageParam: string; signal: AbortSignal }) =>
      client().listHiddenRemoteServers({ page: { cursor: pageParam, limit: 30 } }, { signal }),
    initialPageParam: "",
    getNextPageParam: nextCursor,
  }),

  /** An account elsewhere, looked up on its server (WebFinger). */
  account: (client: Federation, address: string) => ({
    queryKey: federationKeys.account(address),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      client().lookUpRemoteAccount({ address }, { signal }),
    // Each lookup may ask another server: not again on every focus.
    staleTime: 60_000,
    retry: false,
  }),
};

/** Whether a text is an address of the fediverse: `@name@host` (the first `@` optional). */
export function isRemoteAddress(text: string): boolean {
  return /^@?[A-Za-z0-9_.-]{1,64}@[A-Za-z0-9.-]+(:\d+)?$/.test(text.trim());
}

/** An address as `@name@host`, whether it was typed with the first `@` or not. */
export function normalizeAddress(text: string): string {
  const trimmed = text.trim();
  return trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
}

/** The host a link leads to (`m.example`, with its port if it has one), shown next to it; "" if none. */
export function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return "";
  }
}

/** The server of an address (`@name@host` → `host`); "" for anything else. */
export function hostOfAddress(address: string): string {
  return address.trim().replace(/^@/, "").split("@")[1] ?? "";
}

/** The `federation` strings key of a server policy. */
export function policyKey(
  policy: federation.InstancePolicy | undefined,
): "none" | "silence" | "limit" | "suspend" {
  switch (policy) {
    case federation.InstancePolicy.SILENCE:
      return "silence";
    case federation.InstancePolicy.LIMIT:
      return "limit";
    case federation.InstancePolicy.SUSPEND:
      return "suspend";
    default:
      return "none";
  }
}

/** The `federation` strings key of the follow button for this state. */
export function followStateText(
  state: federation.RemoteFollowState | undefined,
): "account.follow" | "account.pending" | "account.following" {
  switch (state) {
    case federation.RemoteFollowState.PENDING:
      return "account.pending";
    case federation.RemoteFollowState.FOLLOWING:
      return "account.following";
    default:
      return "account.follow";
  }
}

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
