import { createAccount, expect, test } from "./support";

test("edit your profile from Me and from the profile itself", async ({ page, me, request }) => {
  const edit = page.getByRole("link", { name: "プロフィールを編集", exact: true });
  await page.goto("/me");
  await edit.click();
  await expect(page).toHaveURL(/\/settings\/profile$/);

  await page.goto(`/u/${me.handle}`);
  await edit.click();
  await expect(page).toHaveURL(/\/settings\/profile$/);

  const other = await createAccount(request, "other");
  await page.goto(`/u/${other.handle}`);
  await expect(page.getByText(`@${other.handle}`, { exact: true })).toBeVisible();
  await expect(edit).toHaveCount(0);
});
