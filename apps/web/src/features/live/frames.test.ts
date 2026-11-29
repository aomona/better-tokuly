import { create } from "@bufbuild/protobuf";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { live } from "@tokuly/api";
import { liveKeys } from "@tokuly/core/live";
import type { TFunction } from "i18next";
import { describe, expect, it, vi } from "vitest";
import { applyOwnLiveEvent } from "./frames";

describe("the person's own stream", () => {
  it("a list being read when it changes is read again, not joined", async () => {
    const queryClient = new QueryClient();
    const answers: ((streams: live.StreamSummary[]) => void)[] = [];
    const key = liveKeys.channelStreams("c1", live.StreamStatus.UNSPECIFIED);
    const list = new QueryObserver(queryClient, {
      queryKey: key,
      queryFn: () => new Promise<live.StreamSummary[]>((resolve) => answers.push(resolve)),
      retry: false,
    });
    const stop = list.subscribe(() => {});

    const onAir = create(live.StreamSummarySchema, { id: "s1", status: live.StreamStatus.LIVE });
    applyOwnLiveEvent(
      queryClient,
      { case: "streamUpdated", value: onAir },
      { t: ((key: string) => key) as TFunction<"live">, openClip: () => {} },
    );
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
