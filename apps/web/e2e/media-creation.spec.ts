import { expect, test } from "./support";

test("the watch page starts all three creator flows from the same menu", async ({
  page,
  me: _me,
}) => {
  for (const [label, path] of [
    ["動画をアップロード", "/studio/upload"],
    ["ショートを投稿", "/shorts/new"],
    ["配信する", "/studio/live/new"],
  ]) {
    await page.goto("/watch");
    await page.getByRole("button", { name: "投稿・配信", exact: true }).click();
    await page.getByRole("menuitem", { name: label, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
  }
});
