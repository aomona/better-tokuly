import { expect, test } from "@playwright/test";
import { createAccount, createChannel, goLive, hasFfmpeg, rpc, signIn } from "./helpers";

test("a streamer watches their stream as viewers get it, and reaches its archive once over", async ({
  page,
  request,
}, testInfo) => {
  test.skip(!hasFfmpeg(), "needs ffmpeg for the encoder");
  test.setTimeout(240_000);
  const streamer = await createAccount(request, "monitor");
  await createChannel(request, streamer, "モニターてすと");
  await signIn(page, request, streamer);
  // An encoder (ffmpeg's test pattern over RTMP), as OBS would send it.
  const { streamId, stop } = await goLive(request, streamer, "モニターで確認する配信");
  try {
    await page.locator(`[data-testid="stream-row"][data-stream-id="${streamId}"]`).click();

    // The monitor plays what viewers get: low latency first (the stream's setting), silent.
    const monitor = page.getByTestId("monitor");
    const video = monitor.getByTestId("monitor-video");
    await expect(video).toHaveAttribute("data-transport", "webrtc", { timeout: 30_000 });
    await expect(video).toHaveAttribute("data-playing", "true", { timeout: 30_000 });
    await expect(monitor.getByTestId("monitor-latency")).toHaveText("遅延ほぼなし");
    await expect(monitor.getByRole("button", { name: "音を出す" })).toBeVisible();
    await expect(monitor).toContainText("視聴者は低遅延で見ています");

    // Over HLS too, with how far behind it is.
    await monitor.getByRole("button", { name: "HLS" }).click();
    await expect(video).toHaveAttribute("data-transport", "hls");
    await expect(video).toHaveAttribute("data-playing", "true", { timeout: 45_000 });
    await expect(monitor.getByTestId("monitor-latency")).toHaveText(/遅延 約\d+秒/, {
      timeout: 30_000,
    });
    await page.screenshot({ path: testInfo.outputPath("monitor-live.png") });
  } finally {
    await stop();
  }

  // Over: the monitor goes, the archive is made, and it opens on the web.
  await expect(page.getByTestId("monitor")).toHaveCount(0, { timeout: 30_000 });
  const archive = page.getByTestId("archive");
  await expect(archive).toHaveAttribute("data-status", "ready", { timeout: 150_000 });
  const read = await rpc<{ stream: { archiveVideoId?: string; summary: { shortId: string } } }>(
    request,
    "tokuly.live.v1.LiveStreamService/GetStream",
    { streamId },
    streamer,
  );
  expect(read.stream.archiveVideoId).toBeTruthy();
  await page.screenshot({ path: testInfo.outputPath("archive-ready.png") });
  const opened = page.waitForEvent("popup");
  await archive.getByRole("button", { name: "アーカイブを見る" }).click();
  expect(new URL((await opened).url()).pathname).toBe(`/live/${read.stream.summary.shortId}`);
});
