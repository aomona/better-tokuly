import { describe, expect, it } from "bun:test";
import type { NativeModule } from "../../../app.contract.d.ts";
import * as webModule from "../../../modules/web/index.js";
import {
  cancelNativeCallDeadline,
  clearNativeWebData,
  nativeBridgeStatus,
  queryNativeStatus,
  scheduleNativeCallDeadline,
  trimNativeVideo,
} from "../native.ts";

function makeMockNative(
  impl: (request: Record<string, unknown>) => Promise<Record<string, unknown>>,
): NativeModule {
  return {
    available: true,
    call: () => ({}),
    later: impl,
    watch: () => {},
  };
}

describe("Phase 3 native bridge helpers & web module", () => {
  it("reports customModulesLoaded: true in phase-3-native", () => {
    const withoutHost = nativeBridgeStatus();
    expect(withoutHost.customModulesLoaded).toBe(true);
    expect(withoutHost.phase).toBe("phase-3-native");
    expect(withoutHost.hostAvailable).toBe(false);
    expect(withoutHost.modules).toEqual([
      "tokuly-map",
      "tokuly-rtc-view",
      "tokuly-trim",
      "tokuly-call-deadline",
      "tokuly-web-data",
    ]);

    const withHost = nativeBridgeStatus(makeMockNative(async () => ({})));
    expect(withHost.hostAvailable).toBe(true);
  });

  it("exposes ABI v1 and roster tags on modules/web/index.js", () => {
    expect(webModule.abi).toBe(1);
    expect(Object.keys(webModule.roster)).toEqual(["tokuly-map", "tokuly-rtc-view"]);
  });

  it("handles tokuly-status, tokuly-web-data, tokuly-trim, and tokuly-call-deadline via web module", async () => {
    const changedTopics: string[] = [];
    let currentTime = 1000;
    webModule.connect({
      agent: true,
      now: () => currentTime,
      changed: (topic: string) => changedTopics.push(topic),
    });

    const native = makeMockNative((req) => webModule.later(req));

    const status = await queryNativeStatus(native);
    expect(status.ok).toBe(true);
    expect(status.customModulesLoaded).toBe(true);
    expect(status.platform).toBe("web");

    const cleared = await clearNativeWebData(native);
    expect(cleared.ok).toBe(true);
    expect(cleared.cleared).toBe(true);
    expect(cleared.fallback).toBe(false);

    const trimmed = await trimNativeVideo(native, {
      uri: "app:/media/clip.mp4",
      startMs: 1000,
      endMs: 9500,
    });
    expect(trimmed.ok).toBe(true);
    expect(trimmed.durationMs).toBe(8500);
    expect(trimmed.outputUri).toBe("app:/media/clip.mp4");
    expect(trimmed.mode).toBe("web-spec");

    const badTrim = await trimNativeVideo(native, {
      uri: "app:/media/clip.mp4",
      startMs: 5000,
      endMs: 2000,
    });
    expect(badTrim.ok).toBe(false);
    expect(badTrim.error).toContain("開始位置");

    currentTime = 1000;
    const scheduled = await scheduleNativeCallDeadline(native, "call_123", 1020);
    expect(scheduled.ok).toBe(true);
    expect(scheduled.scheduled).toBe(true);
    expect(scheduled.delayMs).toBe(20);

    await new Promise((r) => setTimeout(r, 40));
    expect(changedTopics).toContain("tokuly-call-deadline");

    const scheduledForCancel = await scheduleNativeCallDeadline(native, "call_cancel", 5000);
    expect(scheduledForCancel.scheduled).toBe(true);
    const cancelled = await cancelNativeCallDeadline(native, "call_cancel");
    expect(cancelled.ok).toBe(true);
    expect(cancelled.cancelled).toBe(true);
  });

  it("falls back gracefully when native bridge is unavailable and rethrows bake errors", async () => {
    expect((await clearNativeWebData(null)).fallback).toBe(true);
    expect((await trimNativeVideo(null, { uri: "x.mp4", startMs: 0, endMs: 2000 })).mode).toBe(
      "spec-only",
    );
    expect((await scheduleNativeCallDeadline(null, "call_1", 1000)).fallback).toBe(true);

    const bakeNative = makeMockNative(async () => {
      throw new Error("EXACT_BAKE_ABORT");
    });
    const res = await queryNativeStatus(bakeNative);
    expect(res.ok).toBe(false);
    expect(res.error).toContain("EXACT_BAKE_ABORT");
  });
});
