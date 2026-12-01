import type { APIRequestContext } from "@playwright/test";
import { type Account, befriend, createAccount, expect, rpc, signInAs, test } from "./support";

test.describe.configure({ timeout: 120_000 });

test("a received request names the friends both know, whatever the sender shows", async ({
  page,
  request,
}) => {
  const year = new Date().getFullYear();
  const teen = await createAccount(request, "Teen", { birthdate: `${year - 15}-04-02` });
  const mio = await createAccount(request, "Mio");
  const sora = await createAccount(request, "Sora");
  const sender = await createAccount(request, "Sender");
  // A minor takes requests from friends of friends only: the teen asks first.
  for (const friend of [mio, sora]) {
    await befriend(request, teen, friend);
    await befriend(request, sender, friend);
  }
  const { settings } = await rpc<{ settings: { privacy: Record<string, unknown> } }>(
    request,
    "tokuly.identity.v1.AccountService/GetSettings",
    {},
    sender,
  );
  await rpc(
    request,
    "tokuly.identity.v1.AccountService/UpdateSettings",
    { privacy: { ...settings.privacy, friendListVisibleTo: "AUDIENCE_NOBODY" } },
    sender,
  );
  await rpc(
    request,
    "tokuly.social.v1.FriendService/SendFriendRequest",
    { userId: teen.userId },
    sender,
  );

  await signInAs(page, teen);
  await page.goto("/friends");
  await page.getByRole("tab", { name: /リクエスト/ }).click();
  await expect(page.getByText(/(Mio、Sora|Sora、Mio)と共通のともだち/)).toBeVisible();
});

test("a friend who unfriends or blocks me leaves my open list, a withdrawn request my badge", async ({
  page,
  me,
  request,
}) => {
  const aoi = await createAccount(request, "Aoi");
  const ren = await createAccount(request, "Ren");
  await befriend(request, me, aoi);
  await befriend(request, me, ren);
  const sender = await createAccount(request, "Sender");
  const sent = await rpc<{ request: { id: string } }>(
    request,
    "tokuly.social.v1.FriendService/SendFriendRequest",
    { userId: me.userId },
    sender,
  );

  await page.goto("/friends");
  const list = page.getByRole("main");
  await expect(list.getByText("Aoi", { exact: true })).toBeVisible();
  await expect(list.getByText("Ren", { exact: true })).toBeVisible();
  const requests = page.getByRole("tab", { name: /リクエスト/ });
  await expect(requests).toHaveText(/1/);

  // Both happen on the other side, while the screen is open: the realtime connection says so.
  await rpc(request, "tokuly.social.v1.FriendService/RemoveFriend", { userId: me.userId }, aoi);
  await rpc(request, "tokuly.social.v1.FriendService/BlockUser", { userId: me.userId }, ren);
  await expect(list.getByText("Aoi", { exact: true })).toHaveCount(0);
  await expect(list.getByText("Ren", { exact: true })).toHaveCount(0);

  await rpc(
    request,
    "tokuly.social.v1.FriendService/CancelFriendRequest",
    { requestId: sent.request.id },
    sender,
  );
  await expect(requests).toHaveText("リクエスト");
});

/** The code of `account`'s friend invite link (`<instance>/invite/<code>`). */
async function inviteCodeOf(request: APIRequestContext, account: Account): Promise<string> {
  const { invite } = await rpc<{ invite: { code: string; url: string } }>(
    request,
    "tokuly.social.v1.FriendService/GetMyInvite",
    {},
    account,
  );
  expect(invite.url).toMatch(new RegExp(`/invite/${invite.code}$`));
  return invite.code;
}

test("a friend invite link names who invited and sends them a request (#1212)", async ({
  page,
  me,
  request,
}) => {
  const aoi = await createAccount(request, "Aoi");
  const code = await inviteCodeOf(request, aoi);

  await page.goto(`/invite/${code}`);
  await expect(page.getByRole("heading", { name: "Aoiさんからの招待だよ！" })).toBeVisible();
  await expect(page.getByRole("link", { name: "アプリで開く" })).toHaveAttribute(
    "href",
    `tokuly://invite/${code}`,
  );
  await page.getByRole("button", { name: "ともだちになる" }).click();
  await expect(page.getByText("リクエストを送ったよ！返事を待とう")).toBeVisible();

  const { requests } = await rpc<{ requests: { from?: { id: string } }[] }>(
    request,
    "tokuly.social.v1.FriendService/ListFriendRequests",
    { direction: "FRIEND_REQUEST_DIRECTION_INCOMING" },
    aoi,
  );
  expect(requests.map((incoming) => incoming.from?.id)).toEqual([me.userId]);

  // One's own link says so instead of offering a request to oneself.
  await page.goto(`/invite/${await inviteCodeOf(request, me)}`);
  await expect(page.getByText("これはあなたの招待リンクだよ。")).toBeVisible();
});

test("a friend invite link shows a visitor without an account who invited them, and a bad one says so", async ({
  browser,
  request,
}, testInfo) => {
  const aoi = await createAccount(request, "Aoi");
  const code = await inviteCodeOf(request, aoi);
  const context = await browser.newContext({
    baseURL: testInfo.project.use.baseURL,
    locale: "ja-JP",
    viewport: testInfo.project.use.viewport,
  });
  const visitor = await context.newPage();
  await visitor.goto(`/invite/${code}`);
  await expect(visitor.getByRole("heading", { name: "Aoiさんからの招待だよ！" })).toBeVisible();
  // Sign-up carries the code (the inviter gets the intro); both come back here.
  await expect(
    visitor.getByRole("link", { name: "アカウントをつくってともだちになる" }),
  ).toHaveAttribute("href", new RegExp(`invite=${code}.*redirect=.*invite.*${code}`));
  await expect(visitor.getByRole("link", { name: "ログインしてともだちになる" })).toHaveAttribute(
    "href",
    new RegExp(`redirect=.*invite.*${code}`),
  );

  await visitor.goto("/invite/nosuchcode0");
  await expect(visitor.getByText("この招待リンクは使えないみたい")).toBeVisible();
  await context.close();
});
