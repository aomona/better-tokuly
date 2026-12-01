import { type common, live, shorts, toMillis, video } from "@tokuly/api";

export type WorkState =
  | "draft"
  | "processing"
  | "failed"
  | "scheduled"
  | "published"
  | "live"
  | "ended";
export type WorkFilter = "all" | "attention" | "upcoming";

export interface StudioWork {
  format: "video" | "shorts" | "live";
  id: string;
  title: string;
  image?: common.Image;
  state: WorkState;
  createdAt: number;
  scheduledAt?: number;
}

function videoState(item: video.VideoSummary): WorkState {
  if (item.processing === video.ProcessingState.FAILED) return "failed";
  if (item.processing === video.ProcessingState.PROCESSING) return "processing";
  if (item.status === video.VideoStatus.SCHEDULED) return "scheduled";
  return item.status === video.VideoStatus.PUBLISHED ? "published" : "draft";
}

function shortState(status: shorts.ShortStatus): WorkState {
  if (status === shorts.ShortStatus.FAILED) return "failed";
  return status === shorts.ShortStatus.PUBLISHED ? "published" : "processing";
}

function streamState(item: live.StreamSummary): WorkState {
  if (item.status === live.StreamStatus.LIVE) return "live";
  if (item.status === live.StreamStatus.ENDED) return "ended";
  return item.scheduledAt ? "scheduled" : "draft";
}

export function recentWork({
  videos,
  shortItems,
  streams,
}: {
  videos: video.VideoSummary[];
  shortItems: shorts.Short[];
  streams: live.StreamSummary[];
}): StudioWork[] {
  const work: StudioWork[] = [
    ...videos.map((item) => ({
      format: "video" as const,
      id: item.shortId || item.id,
      title: item.title,
      image: item.thumbnail,
      state: videoState(item),
      createdAt: toMillis(item.createdAt),
      scheduledAt:
        item.status === video.VideoStatus.SCHEDULED ? toMillis(item.scheduledAt) : undefined,
    })),
    ...shortItems
      .filter((item) => item.status !== shorts.ShortStatus.WITHDRAWN)
      .map((item) => ({
        format: "shorts" as const,
        id: item.shortId || item.id,
        title: item.caption,
        image: item.cover,
        state: shortState(item.status),
        createdAt: toMillis(item.createdAt),
      })),
    ...streams.map((item) => ({
      format: "live" as const,
      id: item.shortId || item.id,
      title: item.title,
      image: item.thumbnail,
      state: streamState(item),
      createdAt: toMillis(item.createdAt),
      scheduledAt:
        item.status === live.StreamStatus.UPCOMING ? toMillis(item.scheduledAt) : undefined,
    })),
  ];
  return work
    .filter((item) => item.id)
    .sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
}

export function filterWork(items: StudioWork[], filter: WorkFilter): StudioWork[] {
  if (filter === "attention")
    return items.filter(({ state }) => state === "failed" || state === "draft");
  if (filter === "upcoming")
    return items
      .filter(
        ({ state, scheduledAt }) => state === "live" || Boolean(scheduledAt && state !== "failed"),
      )
      .sort((a, b) => (a.scheduledAt ?? 0) - (b.scheduledAt ?? 0));
  return items;
}

export function workDestination({ format, id }: StudioWork) {
  switch (format) {
    case "video":
      return { to: "/studio/videos/$videoId", params: { videoId: id } } as const;
    case "shorts":
      return { to: "/shorts/studio/$shortId", params: { shortId: id } } as const;
    case "live":
      return { to: "/studio/live/$streamId", params: { streamId: id } } as const;
  }
}
