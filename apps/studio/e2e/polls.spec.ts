import { expect, test } from "@playwright/test";
import { createAccount, createChannel, rpc, signIn } from "./helpers";

test("a streamer runs a poll and watches the votes come in", async ({ page, request }) => {
  const streamer = await createAccount(request, "polls");
  await createChannel(request, streamer, "アンケートてすと");
  const viewer = await createAccount(request, "voter");
  await signIn(page, request, streamer);

  await page.getByRole("button", { name: "配信を作る" }).click();
  const create = page.getByRole("dialog");
  await create.getByLabel("タイトル").fill("アンケートの配信");
  await create.getByRole("button", { name: "配信を作る" }).click();
  const polls = page.getByTestId("polls");
  await expect(polls).toBeVisible();

  // A question, three options (one added), one minute.
  await polls.getByRole("button", { name: "アンケートをはじめる" }).click();
  const dialog = page.getByRole("dialog", { name: "アンケートを作る" });
  await dialog.getByRole("textbox", { name: "質問" }).fill("次はなにする？");
  await dialog.getByRole("textbox", { name: "選択肢 1", exact: true }).fill("ゲーム");
  await dialog.getByRole("textbox", { name: "選択肢 2", exact: true }).fill("雑談");
  await dialog.getByRole("button", { name: "選択肢をふやす" }).click();
  await dialog.getByRole("textbox", { name: "選択肢 3", exact: true }).fill("歌");
  await dialog.getByRole("button", { name: "1分" }).click();
  await dialog.getByRole("button", { name: "スタート！" }).click();
  await expect(page.getByText("アンケートをはじめたよ！")).toBeVisible();
  const poll = polls.getByTestId("poll").first();
  await expect(poll).toContainText("次はなにする？");
  await expect(poll).toContainText("のこり");
  await expect(polls.getByRole("button", { name: "アンケートをはじめる" })).toHaveCount(0);

  // A viewer's vote arrives live.
  const streamId =
    (await page.getByTestId("stream-row").first().getAttribute("data-stream-id")) ?? "";
  const listed = await rpc<{ polls: { id: string }[] }>(
    request,
    "tokuly.live.v1.LivePollService/ListPolls",
    { streamId },
    streamer,
  );
  await rpc(
    request,
    "tokuly.live.v1.LivePollService/VotePoll",
    { pollId: listed.polls[0]?.id, option: 2 },
    viewer,
  );
  await expect(poll.getByTestId("poll-votes")).toHaveText("1票");
  await expect(poll.getByTestId("poll-share").nth(1)).toContainText("100%");

  // Closed early: its result stays, and the next one can start.
  await poll.getByRole("button", { name: "締め切る" }).click();
  await expect(poll).toHaveAttribute("data-closed", "true");
  await expect(poll).toContainText("結果");
  await expect(polls.getByRole("button", { name: "アンケートをはじめる" })).toBeVisible();
});
