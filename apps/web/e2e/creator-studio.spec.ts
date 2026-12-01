import { expect, rpc, test } from "./support";

test("the video, shorts and live studios keep the selected channel across navigation", async ({
  page,
  request,
  me,
}) => {
  const prefix = me.userId.replaceAll("-", "").slice(0, 10);
  for (const [index, name] of ["制作チャンネル", "配信チャンネル"].entries()) {
    await rpc(
      request,
      "tokuly.video.v1.ChannelService/CreateChannel",
      { handle: `studio_${prefix}_${index}`, name },
      me,
    );
  }

  await page.goto("/studio");
  const channel = page.getByRole("button", { name: "配信チャンネル", exact: true });
  await channel.click();
  await expect(channel).toHaveAttribute("aria-pressed", "true");

  const formats = page.getByRole("navigation", { name: "スタジオ", exact: true });
  await expect(formats.getByRole("link", { name: "概要", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await formats.getByRole("link", { name: "動画", exact: true }).click();
  await expect(page).toHaveURL(/\/studio\/videos$/);
  await expect(channel).toHaveAttribute("aria-pressed", "true");
  await formats.getByRole("link", { name: "ショート", exact: true }).click();
  await expect(page).toHaveURL(/\/shorts\/studio$/);
  await expect(channel).toHaveAttribute("aria-pressed", "true");

  const all = page.getByRole("button", { name: "すべてのチャンネル" });
  await all.click();
  await expect(all).toHaveAttribute("aria-pressed", "true");

  await formats.getByRole("link", { name: "ライブ", exact: true }).click();
  await expect(page).toHaveURL(/\/studio\/live$/);
  await expect(channel).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(channel).toHaveAttribute("aria-pressed", "true");
  await expect(formats.getByRole("link", { name: "ライブ", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
});
