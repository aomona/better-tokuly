import { create } from "@bufbuild/protobuf";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { live } from "@tokuly/api";
import { liveKeys } from "@tokuly/core/live";
import { describe, expect, it, vi } from "vitest";

const frames = vi.hoisted(() => ({ deliver: (_frame: unknown) => {} }));
vi.mock("#/lib/realtime", () => ({
  realtime: {
    onFrame: (handle: (frame: unknown) => void) => {
      frames.deliver = handle;
      return () => {};
    },
  },
}));
// The chats and totals of open streams are not asked for here.
vi.mock("#/lib/api", () => ({
  analyticsClient: vi.fn(),
  chatClient: vi.fn(),
  friendClient: vi.fn(),
}));

const { followOwnStreams } = await import("./room");

/** What the live domain tells the streamer alone: one of their streams changed. */
const streamUpdated = (summary: live.StreamSummary) => ({
  topic: "",
  body: {
    case: "live",
    value: create(live.LiveEventSchema, { event: { case: "streamUpdated", value: summary } }),
  },
});

describe("the streamer's own streams", () => {
  it("a list being read when one of them changes is read again, not joined", async () => {
    const queryClient = new QueryClient();
    const answers: ((streams: live.StreamSummary[]) => void)[] = [];
    const key = liveKeys.channelStreams("c1", live.StreamStatus.UNSPECIFIED);
    const list = new QueryObserver(queryClient, {
      queryKey: key,
      queryFn: () => new Promise<live.StreamSummary[]>((resolve) => answers.push(resolve)),
      retry: false,
    });
    const stop = list.subscribe(() => {});
    followOwnStreams(queryClient);

    const onAir = create(live.StreamSummarySchema, { id: "s1", status: live.StreamStatus.LIVE });
    frames.deliver(streamUpdated(onAir));
    // The first read was answered before the stream went on air.
    answers[0]?.([
      create(live.StreamSummarySchema, { id: "s1", status: live.StreamStatus.UPCOMING }),
    ]);
    expect(answers).toHaveLength(2);
    answers[1]?.([onAir]);
    await vi.waitFor(() =>
      expect(queryClient.getQueryData<live.StreamSummary[]>(key)?.[0]?.status).toBe(
        live.StreamStatus.LIVE,
      ),
    );
    stop();
  });
});
