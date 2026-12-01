import { video } from "@tokuly/api";
import { type ClientSource, journal, nextCursor } from "../query";
import { videoKeys } from "./keys";
import type { Feed } from "./search";

const { VideoCategory, TrafficSource } = video;

/** What a visit from each feed reports as where the viewer came from. */
export const FEED_SOURCES: Record<Feed, video.TrafficSource> = {
  home: TrafficSource.HOME,
  subscriptions: TrafficSource.SUBSCRIPTIONS,
  trending: TrafficSource.TRENDING,
};

/** Trending is filtered by the server; the other two feeds are filtered by the app, from what is loaded. */
export function feedKey(feed: Feed, category: video.VideoCategory) {
  return feed === "home"
    ? videoKeys.home
    : feed === "subscriptions"
      ? videoKeys.subscriptionsFeed
      : videoKeys.trending(category);
}

export interface FeedPage {
  videos: video.VideoSummary[];
  page?: { nextCursor: string };
}

/** One page of a feed. */
export function loadFeedPage(
  client: ClientSource<typeof video.VideoFeedService>,
  feed: Feed,
  category: video.VideoCategory,
  cursor: string,
  signal?: AbortSignal,
): Promise<FeedPage> {
  const page = { limit: 24, cursor };
  const options = { signal };
  if (feed === "home") return client().getHomeFeed({ page }, options);
  if (feed === "subscriptions") return client().getSubscriptionsFeed({ page }, options);
  return client().listTrending({ category, page }, options);
}

/**
 * Query options of a feed, page by page. Its reads go through the journal, so
 * a card pushed while a page is read (`applyVideoEvent`) is applied to it.
 */
export function feedQuery(
  client: ClientSource<typeof video.VideoFeedService>,
  feed: Feed,
  category: video.VideoCategory,
) {
  return {
    queryKey: feedKey(feed, category),
    queryFn: ({ pageParam, signal }: { pageParam: string; signal: AbortSignal }) =>
      loadFeedPage(client, feed, category, pageParam, signal),
    initialPageParam: "",
    getNextPageParam: nextCursor,
    persister: journal,
  };
}

/**
 * Query options of a channel's videos tab, cached under its `handle` and read
 * by `channel` (its handle or ID), through the journal like the feeds.
 */
export function channelVideosQuery(
  client: ClientSource<typeof video.ChannelService>,
  handle: string,
  channel: string,
  sort: video.ChannelVideoSort,
  origin: video.VideoOrigin = video.VideoOrigin.UNSPECIFIED,
) {
  return {
    queryKey: videoKeys.channelVideos(handle, sort, origin),
    queryFn: ({ pageParam, signal }: { pageParam: string; signal: AbortSignal }) =>
      client().listChannelVideos(
        { channelId: channel, sort, origin, page: { limit: 24, cursor: pageParam } },
        { signal },
      ),
    initialPageParam: "",
    getNextPageParam: nextCursor,
    persister: journal,
  };
}

/** What the viewer asked not to see again, kept until they leave the feed (so it can be undone in place). */
export type Dismissal = { kind: "video" } | { kind: "channel"; channelId: string };

/**
 * The cards a feed shows from its loaded pages: each video once, of the
 * chosen genre, without the other videos of a channel the viewer turned
 * away (the dismissed card itself stays, as the way back).
 */
export function feedVideos(
  pages: readonly FeedPage[],
  feed: Feed,
  category: video.VideoCategory,
  dismissed: Readonly<Record<string, Dismissal>> = {},
): video.VideoSummary[] {
  const hiddenChannels = new Set(
    Object.values(dismissed).flatMap((entry) =>
      entry.kind === "channel" ? [entry.channelId] : [],
    ),
  );
  const seen = new Set<string>();
  return pages
    .flatMap((page) => page.videos)
    .filter((summary) => {
      if (seen.has(summary.id)) return false;
      seen.add(summary.id);
      if (
        feed !== "trending" &&
        category !== VideoCategory.UNSPECIFIED &&
        summary.category !== category
      )
        return false;
      return dismissed[summary.id] !== undefined || !hiddenChannels.has(summary.channel?.id ?? "");
    });
}

/**
 * Whether the viewer has uploaded any video, whatever its state. An empty home
 * says "upload your first" only to someone who has none; anyone else has theirs
 * in the studio (drafts, or a video that went private or was taken down).
 */
export function hasUploadsQuery(client: ClientSource<typeof video.VideoService>) {
  return {
    queryKey: videoKeys.hasUploads,
    queryFn: async ({ signal }: { signal: AbortSignal }) =>
      (await client().listStudioVideos({ page: { limit: 1 } }, { signal })).videos.length > 0,
  };
}
