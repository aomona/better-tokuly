import { type APIRequestContext, expect, type Page, test } from "@playwright/test";

/** The server the page talks to (`VITE_TOKULY_URL`); the tests arrange their state through it too. */
const API = `${(process.env.VITE_TOKULY_URL ?? "http://localhost:3000").replace(/\/+$/, "")}/api`;

interface Account {
  handle: string;
  accessToken: string;
}

async function rpc<T>(
  request: APIRequestContext,
  procedure: string,
  body: object,
  as?: Account,
): Promise<T> {
  const response = await request.post(`${API}/${procedure}`, {
    data: body,
    headers: {
      "content-type": "application/json",
      ...(as ? { authorization: `Bearer ${as.accessToken}` } : {}),
    },
  });
  if (!response.ok())
    throw new Error(`${procedure}: ${response.status()} ${await response.text()}`);
  return (await response.json()) as T;
}

const suffix = () =>
  `${Date.now().toString(36).slice(-5)}${Math.random().toString(36).slice(2, 5)}`;

async function createAccount(request: APIRequestContext, name: string): Promise<Account> {
  const handle = `${name}_${suffix()}`;
  const auth = await rpc<{ accessToken: string }>(
    request,
    "tokuly.identity.v1.AuthService/SignUp",
    {
      email: `${handle}@e2e.tokuly.test`,
      password: "correct horse battery",
      handle,
      displayName: name,
      birthdate: "2000-04-02",
      acceptTerms: true,
    },
  );
  return { handle, accessToken: auth.accessToken };
}

/** Signs in the way a person does: the studio shows a code, their browser approves it. */
async function signIn(page: Page, request: APIRequestContext, as: Account) {
  await page.goto("/");
  await page.getByRole("button", { name: "ブラウザでログイン" }).click();
  const code = (await page.getByTestId("user-code").textContent())?.trim() ?? "";
  expect(code).not.toBe("");
  await rpc(
    request,
    "tokuly.identity.v1.AuthService/ApproveDeviceLogin",
    { userCode: code, approve: true },
    as,
  );
  await expect(page.getByText(`${as.handle.split("_")[0]} でログイン中`)).toBeVisible();
}

test("a streamer signs in with a code, makes a stream, sees its key and moderates the chat", async ({
  page,
  request,
}) => {
  const streamer = await createAccount(request, "studio");
  await rpc(
    request,
    "tokuly.video.v1.ChannelService/CreateChannel",
    { handle: `ch_${suffix()}`, name: "スタジオてすと" },
    streamer,
  );
  const viewer = await createAccount(request, "viewer");

  // Signing in: the studio shows a code, the streamer's browser approves it.
  await signIn(page, request, streamer);

  // A new stream, and what OBS needs: the key stays masked until asked for.
  await page.getByRole("button", { name: "配信を作る" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("タイトル").fill("Studio からの配信テスト");
  await dialog.getByRole("button", { name: "配信を作る" }).click();
  await expect(page.getByTestId("stream-view")).toBeVisible();
  const key = page.getByTestId("stream-key-value");
  await expect(key).toHaveText("••••••••••••");
  await page.getByRole("button", { name: "ストリームキーを表示" }).click();
  await expect(key).not.toHaveText("••••••••••••");

  // A viewer's line arrives live; the streamer pins it, then deletes it.
  const streamId =
    (await page.getByTestId("stream-row").first().getAttribute("data-stream-id")) ?? "";
  await rpc(
    request,
    "tokuly.live.v1.LiveChatService/SendChatMessage",
    { streamId, text: "こんばんは！" },
    viewer,
  );
  const line = page.getByTestId("chat-line").filter({ hasText: "こんばんは！" });
  await expect(line).toBeVisible();
  await line.hover();
  await line.getByRole("button", { name: "いちばん上に固定する" }).click();
  await expect(page.getByTestId("pinned-line")).toContainText("こんばんは！");
  await line.hover();
  await line.getByRole("button", { name: "メッセージを削除" }).click();
  await expect(line).toHaveCount(0);
  await expect(page.getByTestId("pinned-line")).toHaveCount(0);

  // Slow mode, as the stream's page reads it back.
  await page.getByTestId("slow-mode").selectOption({ label: "30秒" });
  await expect(page.getByText("チャットの設定を保存しました")).toBeVisible();
  const read = await rpc<{ stream: { chat: { slowModeSeconds?: number } } }>(
    request,
    "tokuly.live.v1.LiveStreamService/GetStream",
    { streamId },
    streamer,
  );
  expect(read.stream.chat.slowModeSeconds).toBe(30);
});

test("a streamer adds an OBS widget, copies its URL and sees a test alert in its preview", async ({
  page,
  request,
}) => {
  const streamer = await createAccount(request, "obs");
  await rpc(
    request,
    "tokuly.video.v1.ChannelService/CreateChannel",
    { handle: `ch_${suffix()}`, name: "ウィジェットてすと" },
    streamer,
  );
  await signIn(page, request, streamer);
  // The widget's page reads itself once on load and again once its realtime subscription is in
  // place (`onSubscribed`): only from the second read on does a test alert reach it.
  let widgetReads = 0;
  page.on("response", (response) => {
    if (response.url().endsWith("/tokuly.live.v1.OverlayService/GetOverlay")) widgetReads += 1;
  });

  await page.getByRole("button", { name: "OBSオーバーレイ" }).click();
  await expect(page.getByText("ウィジェットはまだないよ")).toBeVisible();
  await page.getByRole("button", { name: "ウィジェットを追加" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /アラート/ }).click();
  await dialog.getByRole("button", { name: "追加する" }).click();

  // The URL is a secret: hidden, but it copies whole.
  const editor = page.getByTestId("overlay-editor");
  await expect(editor).toBeVisible();
  await expect(page.getByTestId("overlay-url-value")).not.toContainText("/overlay/");
  await editor.getByRole("button", { name: "OBSに貼りつけるURLをコピー" }).click();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("/overlay/");

  // The preview is the widget's own page, the one OBS shows; a test alert pops up in it.
  await expect(page.getByTestId("overlay-preview")).toHaveAttribute("src", copied);
  const preview = page.frameLocator('[data-testid="overlay-preview"]');
  await expect(preview.getByTestId("overlay-root")).toBeAttached();
  await expect.poll(() => widgetReads, { timeout: 30_000 }).toBeGreaterThanOrEqual(2);
  await editor.getByRole("button", { name: "ギフトをテスト" }).click();
  await expect(page.getByText("テストアラートを 1個のアラートに送りました")).toBeVisible();
  await expect(preview.getByText(/コイン/)).toBeVisible();

  // Its options are kept.
  await editor.getByLabel("表示する秒数").fill("12");
  await editor.getByRole("button", { name: "保存する" }).click();
  await expect(page.getByText("ウィジェットを保存しました")).toBeVisible();
  const read = await rpc<{ overlays: { settings: { alertBox: { durationSeconds?: number } } }[] }>(
    request,
    "tokuly.live.v1.OverlayService/ListOverlays",
    { channelId: await channelOf(request, streamer) },
    streamer,
  );
  expect(read.overlays[0]?.settings.alertBox.durationSeconds).toBe(12);
});

async function channelOf(request: APIRequestContext, as: Account): Promise<string> {
  const mine = await rpc<{ channels: { summary: { id: string } }[] }>(
    request,
    "tokuly.video.v1.ChannelService/ListMyChannels",
    {},
    as,
  );
  return mine.channels[0]?.summary.id ?? "";
}
