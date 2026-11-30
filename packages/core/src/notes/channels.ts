import type { QueryClient } from "@tanstack/query-core";
import { notes } from "@tokuly/api";
import type { ClientSource } from "../query";

type Channels = ClientSource<typeof notes.NoteChannelService>;

/**
 * Note channels, the same on every app: themed timelines anyone may follow
 * and post into, made and run by their owner and moderators.
 */

/** The three lists of the channel directory. */
export type ChannelTab = "featured" | "followed" | "managed";

export const CHANNEL_FILTERS: Record<ChannelTab, notes.ChannelFilter> = {
  featured: notes.ChannelFilter.FEATURED,
  followed: notes.ChannelFilter.FOLLOWED,
  managed: notes.ChannelFilter.MANAGED,
};

/** Colours a channel can be given; empty is the app's default. Stored as `#rrggbb`. */
export const CHANNEL_COLORS = [
  "#ff5c8a",
  "#ff8a3d",
  "#ffc83d",
  "#7bd94a",
  "#2ec4b6",
  "#4d9dff",
  "#8b6cff",
  "#c86bfa",
] as const;

export const CHANNEL_NAME_MAX = 50;
export const CHANNEL_DESCRIPTION_MAX = 500;

/**
 * Query keys of channels. They live under `["notes"]`, so the live updates of
 * notes (counters, deletions) reach the channel timelines too.
 */
export const channelKeys = {
  all: ["notes", "channels"] as const,
  lists: ["notes", "channels", "list"] as const,
  list: (tab: ChannelTab, query: string) => ["notes", "channels", "list", tab, query] as const,
  channel: (channelId: string) => ["notes", "channels", "one", channelId] as const,
  timeline: (channelId: string) => ["notes", "channels", "timeline", channelId] as const,
  moderators: (channelId: string) => ["notes", "channels", "moderators", channelId] as const,
};

/** One page of a channel's notes; the pinned notes come with the first. */
export interface ChannelTimelinePage {
  entries: notes.TimelineEntry[];
  pinned: notes.Note[];
  nextCursor: string;
}

export const channelQueries = {
  /** A list of the directory, narrowed by what is typed. */
  list: (client: Channels, tab: ChannelTab, query: string) => ({
    queryKey: channelKeys.list(tab, query),
    queryFn: ({ pageParam }: { pageParam: string }) =>
      client().listChannels({
        filter: CHANNEL_FILTERS[tab],
        query,
        page: { cursor: pageParam, limit: 30 },
      }),
    initialPageParam: "",
    getNextPageParam: (last: notes.ListChannelsResponse) => last.page?.nextCursor || undefined,
  }),
  channel: (client: Channels, channelId: string) => ({
    queryKey: channelKeys.channel(channelId),
    queryFn: async () => (await client().getChannel({ channelId })).channel!,
  }),
  /** A channel's notes, newest first, its pinned notes with the first page. */
  timeline: (client: Channels, channelId: string) => ({
    queryKey: channelKeys.timeline(channelId),
    queryFn: async ({ pageParam }: { pageParam: string }): Promise<ChannelTimelinePage> => {
      const answer = await client().getChannelTimeline({
        channelId,
        page: { cursor: pageParam, limit: 30 },
      });
      return {
        entries: answer.entries,
        pinned: answer.pinnedNotes,
        nextCursor: answer.page?.nextCursor ?? "",
      };
    },
    initialPageParam: "",
    getNextPageParam: (last: ChannelTimelinePage) => last.nextCursor || undefined,
  }),
  moderators: (client: Channels, channelId: string) => ({
    queryKey: channelKeys.moderators(channelId),
    queryFn: async () => (await client().listChannelModerators({ channelId })).moderators,
  }),
};

/** Puts a channel as the server returned it into the cache, and lets the lists load again. */
export function storeChannel(queryClient: QueryClient, channel: notes.NoteChannel): void {
  queryClient.setQueryData(channelKeys.channel(channel.id), channel);
  void queryClient.invalidateQueries({ queryKey: channelKeys.lists });
}

/** After a change to a channel (pins, counts, a new note): it and its notes load again. */
export function refreshChannel(queryClient: QueryClient, channelId: string) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: channelKeys.channel(channelId) }),
    queryClient.invalidateQueries({ queryKey: channelKeys.timeline(channelId) }),
  ]);
}
