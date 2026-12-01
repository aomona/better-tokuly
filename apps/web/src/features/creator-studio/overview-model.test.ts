import { timestampFromMs } from "@bufbuild/protobuf/wkt";
import { create, live, shorts, video } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { filterWork, recentWork, workDestination } from "./overview-model";

const work = recentWork({
  videos: [
    create(video.VideoSummarySchema, {
      shortId: "draft",
      status: video.VideoStatus.DRAFT,
      createdAt: timestampFromMs(2000),
    }),
    create(video.VideoSummarySchema, {
      shortId: "scheduled-video",
      processing: video.ProcessingState.PROCESSING,
      status: video.VideoStatus.SCHEDULED,
      scheduledAt: timestampFromMs(10_000),
      createdAt: timestampFromMs(1000),
    }),
  ],
  shortItems: [
    create(shorts.ShortSchema, {
      shortId: "failed-short",
      status: shorts.ShortStatus.FAILED,
      createdAt: timestampFromMs(3000),
    }),
    create(shorts.ShortSchema, { shortId: "withdrawn", status: shorts.ShortStatus.WITHDRAWN }),
  ],
  streams: [
    create(live.StreamSummarySchema, {
      shortId: "on-air",
      status: live.StreamStatus.LIVE,
      createdAt: timestampFromMs(4000),
    }),
    create(live.StreamSummarySchema, {
      shortId: "scheduled-live",
      status: live.StreamStatus.UPCOMING,
      scheduledAt: timestampFromMs(9000),
    }),
  ],
});

describe("the creator overview", () => {
  it("merges the three formats by creation date and keeps their states", () => {
    expect(work.map(({ id, state }) => [id, state])).toEqual([
      ["on-air", "live"],
      ["failed-short", "failed"],
      ["draft", "draft"],
      ["scheduled-video", "processing"],
      ["scheduled-live", "scheduled"],
    ]);
  });

  it("finds actionable work and shows live streams before scheduled work", () => {
    expect(filterWork(work, "attention").map(({ id }) => id)).toEqual(["failed-short", "draft"]);
    expect(filterWork(work, "upcoming").map(({ id }) => id)).toEqual([
      "on-air",
      "scheduled-live",
      "scheduled-video",
    ]);
  });

  it("opens the existing manager for each item", () => {
    expect(work.slice(0, 3).map(workDestination)).toEqual([
      { to: "/studio/live/$streamId", params: { streamId: "on-air" } },
      { to: "/shorts/studio/$shortId", params: { shortId: "failed-short" } },
      { to: "/studio/videos/$videoId", params: { videoId: "draft" } },
    ]);
  });
});
