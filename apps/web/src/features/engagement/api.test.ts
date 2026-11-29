import { QueryClient } from "@tanstack/react-query";
import { common, create, engagement } from "@tokuly/api";
import { type Engagement, engagementKeys, toEngagement } from "@tokuly/core/engagement";
import { journal } from "@tokuly/core/query";
import { describe, expect, it } from "vitest";
import { applyCounters } from "./api";

const NOTE = common.SubjectType.NOTE;
const subject = { type: NOTE, id: "n1" };
const engagementWith = (comments: number) =>
  toEngagement(
    create(engagement.SubjectEngagementSchema, {
      subject: { type: NOTE, id: "n1" },
      commentCount: BigInt(comments),
    }),
  );

describe("pushed counters", () => {
  it("are not lost to a read of the subject that was on its way", async () => {
    const queryClient = new QueryClient();
    let answer: (value: Engagement) => void = () => {};
    // The engagement is read again (a reconnect); a comment is counted before the answer, made earlier, lands.
    const reading = queryClient.fetchQuery({
      queryKey: engagementKeys.subject(subject),
      queryFn: () => new Promise<Engagement>((resolve) => (answer = resolve)),
      persister: journal,
    });
    applyCounters(
      queryClient,
      NOTE,
      "n1",
      create(engagement.CountersChangedSchema, { commentCount: 4n }),
    );
    answer(engagementWith(3));
    await reading;
    expect(
      queryClient.getQueryData<Engagement>(engagementKeys.subject(subject))?.commentCount,
    ).toBe(4);
  });

  it("reach only the subject they are about", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(engagementKeys.subject({ type: NOTE, id: "other" }), {
      ...engagementWith(1),
      subjectId: "other",
    });
    applyCounters(
      queryClient,
      NOTE,
      "n1",
      create(engagement.CountersChangedSchema, { commentCount: 9n }),
    );
    expect(
      queryClient.getQueryData<Engagement>(engagementKeys.subject({ type: NOTE, id: "other" }))
        ?.commentCount,
    ).toBe(1);
  });
});
