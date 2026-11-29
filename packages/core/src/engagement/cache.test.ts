import { create } from "@bufbuild/protobuf";
import { QueryClient } from "@tanstack/query-core";
import { common, engagement } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { pushTo } from "../query";
import { answerBookmark, answerReaction } from "./cache";
import { engagementKeys } from "./keys";
import { DEFAULT_RULES, type Engagement, LIKE, withCounters, withReactionChange } from "./model";

const subject = { type: common.SubjectType.NOTE, id: "n1" };
const key = engagementKeys.subject(subject);

const before: Engagement = {
  subjectId: "n1",
  likeCount: 2,
  dislikeCount: 0,
  emojiCounts: [],
  emojiTotal: 0,
  distinctEmoji: 0,
  viewerReactions: [],
  rules: DEFAULT_RULES,
  commentCount: 0,
  bookmarkCount: 0,
  shareCount: 0,
  bookmarked: false,
  interactionsEnabled: true,
};

/** Someone else's like and a comment, pushed while the caller's like was on its way. */
const pushedMeanwhile = create(engagement.CountersChangedSchema, {
  reactions: { likeCount: 4n },
  commentCount: 1n,
});

/** The caller likes the note: the guess is on screen and the request on its way. */
function like() {
  const queryClient = new QueryClient();
  queryClient.setQueryData(key, before);
  queryClient.setQueryData(key, withReactionChange(before, { add: LIKE }));
  let answer: (response: engagement.SetReactionResponse) => void = () => {};
  let refuse: (error: Error) => void = () => {};
  const request = new Promise<engagement.SetReactionResponse>((resolve, reject) => {
    answer = resolve;
    refuse = reject;
  });
  const answered = answerReaction(queryClient, subject, before, request);
  const held = () => queryClient.getQueryData<Engagement>(key);
  return { queryClient, answer, refuse, answered, held };
}

describe("the answer to a reaction", () => {
  it("lands under the counts pushed while it was on its way", async () => {
    const { queryClient, answer, answered, held } = like();
    pushTo<Engagement | null>(queryClient, key, (current) =>
      withCounters(current, pushedMeanwhile),
    );
    // The answer counts the caller's like only: it was made before the other one.
    answer(
      create(engagement.SetReactionResponseSchema, {
        reactions: { likeCount: 3n, viewerReaction: { kind: LIKE.kind } },
      }),
    );
    await answered;
    expect(held()?.likeCount).toBe(4);
    expect(held()?.commentCount).toBe(1);
    expect(held()?.viewerReaction?.kind).toBe(LIKE.kind);
  });

  it("refused, puts back what was there before the tap, with the counts pushed meanwhile", async () => {
    const { queryClient, refuse, answered, held } = like();
    pushTo<Engagement | null>(queryClient, key, (current) =>
      withCounters(current, pushedMeanwhile),
    );
    refuse(new Error("refused"));
    await expect(answered).rejects.toThrow("refused");
    expect(held()?.likeCount).toBe(4);
    expect(held()?.commentCount).toBe(1);
    expect(held()?.viewerReactions).toEqual([]);
  });
});

describe("the answer to saving a subject", () => {
  /** Someone else saved it too, pushed while the caller's save was on its way. */
  const savedMeanwhile = create(engagement.CountersChangedSchema, { bookmarkCount: 2n });

  /** The caller saves the note: the guess is on screen and the request on its way. */
  function save() {
    const queryClient = new QueryClient();
    queryClient.setQueryData(key, { ...before, bookmarked: true, bookmarkCount: 1 });
    let answer: (response: engagement.AddBookmarkResponse) => void = () => {};
    let refuse: (error: Error) => void = () => {};
    const request = new Promise<engagement.AddBookmarkResponse>((resolve, reject) => {
      answer = resolve;
      refuse = reject;
    });
    const answered = answerBookmark(
      queryClient,
      subject,
      before,
      request.then((response) => ({ bookmarked: true, bookmarkCount: response.bookmarkCount })),
    );
    pushTo<Engagement | null>(queryClient, key, (current) => withCounters(current, savedMeanwhile));
    const held = () => queryClient.getQueryData<Engagement>(key);
    return { answer, refuse, answered, held };
  }

  it("lands under the count pushed while it was on its way", async () => {
    const { answer, answered, held } = save();
    // The answer counts the caller only: it was made before the other save.
    answer(create(engagement.AddBookmarkResponseSchema, { bookmarkCount: 1n }));
    expect((await answered).bookmarked).toBe(true);
    expect(held()?.bookmarkCount).toBe(2);
    expect(held()?.bookmarked).toBe(true);
  });

  it("refused, is not saved, and keeps the count pushed meanwhile", async () => {
    const { refuse, answered, held } = save();
    refuse(new Error("refused"));
    await expect(answered).rejects.toThrow("refused");
    expect(held()?.bookmarkCount).toBe(2);
    expect(held()?.bookmarked).toBe(false);
  });
});
