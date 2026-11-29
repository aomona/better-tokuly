import { activity, publicNote, startFediverse } from "./fediverse";
import { expect as baseExpect, rpc, signInAs, test } from "./support";

// Following an account on another server: found by address, followed, and
// its public post in the following timeline, marked as from elsewhere, without
// the markup it was sent with. The other server is a stand-in on this
// machine (see `fediverse.ts`), so this runs only where the API federates
// and may reach loopback.

const expect = baseExpect.configure({ timeout: 20_000 });
const FEDERATION = "tokuly.federation.v1.FederationService";
const API_URL = process.env.TOKULY_E2E_API_URL;

test("an account elsewhere is found, followed, and its post reaches the following timeline", async ({
  page,
  request,
  me,
  baseURL,
}) => {
  test.skip(!API_URL, "needs TOKULY_E2E_API_URL: an API on this machine that federates");
  const settings = await rpc<{ settings: { unavailableReason?: string } }>(
    request,
    `${FEDERATION}/GetFederationSettings`,
    {},
    me,
  );
  test.skip(
    settings.settings.unavailableReason === "FEDERATION_UNAVAILABLE_REASON_SERVER",
    "the server does not federate",
  );
  await rpc(request, `${FEDERATION}/UpdateFederationSettings`, { enabled: true }, me);
  const fediverse = await startFediverse(API_URL ?? "", new URL(baseURL ?? "").host);
  try {
    await signInAs(page, me);
    await page.goto("/settings/federation");
    await page
      .getByRole("textbox", { name: "ほかのサーバーのアカウントを探す" })
      .fill(`@bob@${fediverse.host}`);
    await page.getByRole("button", { name: "探す" }).click();
    const card = page.getByTestId("remote-account").first();
    await expect(card).toContainText(`@bob@${fediverse.host}`);
    await expect(card).toContainText("ほかのサーバーからこんにちは");
    await expect(card).not.toContainText("alert");
    await card.getByRole("button", { name: "フォローする" }).click();
    await expect(card.getByRole("button", { name: "承認待ち" })).toBeVisible();

    // The Follow arrives signed; bob's server accepts and posts.
    await expect
      .poll(() => fediverse.received.find((received) => received.type === "Follow"))
      .toBeTruthy();
    const follow = fediverse.received.find((received) => received.type === "Follow");
    expect(await fediverse.post("bob", activity(fediverse, "bob", "Accept", follow))).toBe(202);
    const note = publicNote(
      fediverse,
      "bob",
      '<p>ほかのサーバーから<b>やっほー</b>!<script>alert(1)</script> <a href="https://example.org/">リンク</a></p>',
    );
    expect(await fediverse.post("bob", activity(fediverse, "bob", "Create", note))).toBe(202);

    await page.goto("/notes?tab=following");
    const post = page.getByTestId("remote-note").first();
    await expect(post).toContainText("ほかのサーバーからやっほー!");
    await expect(post).toContainText("ほかのサーバー");
    await expect(post).toContainText(`@bob@${fediverse.host}`);
    await expect(post).not.toContainText("alert");
    await expect(post.getByRole("link", { name: "リンク" })).toHaveAttribute(
      "href",
      "https://example.org/",
    );
    // Read-only: no like or renote here.
    await expect(post.getByRole("button", { name: /いいね/ })).toHaveCount(0);
  } finally {
    await fediverse.close();
  }
});
