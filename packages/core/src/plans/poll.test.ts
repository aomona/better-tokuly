import { create, fromDate, plans } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import {
  buildSlots,
  EMPTY_POLL_FORM,
  pollFormProblem,
  slotDay,
  slotText,
  takesAnswers,
  toCreatePollRequest,
} from "./poll";

const TOKYO = "Asia/Tokyo";
const now = new Date("2026-11-30T03:00:00Z");

describe("date polls", () => {
  it("builds whole days, or each day at each time, on the account's clock", () => {
    expect(buildSlots(["2026-12-05", "2026-12-04"], null, TOKYO)).toEqual([
      { start: { case: "date", value: "2026-12-04" } },
      { start: { case: "date", value: "2026-12-05" } },
    ]);
    const timed = buildSlots(["2026-12-04"], [{ start: "18:00", end: "21:00" }], TOKYO);
    expect(timed).toHaveLength(1);
    expect(timed[0]?.start).toEqual({
      case: "startAt",
      value: fromDate(new Date("2026-12-04T09:00:00Z")),
    });
  });

  it("reads a candidate's day and text where the account is", () => {
    const evening = create(plans.PollSlotSchema, {
      start: { case: "startAt", value: fromDate(new Date("2026-12-04T15:30:00Z")) },
    });
    // Past midnight in Tokyo: the 5th there.
    expect(slotDay(evening, TOKYO)).toBe("2026-12-05");
    expect(slotDay(evening, "UTC")).toBe("2026-12-04");
    expect(slotText(evening, "ja", TOKYO, now)).toMatch(/12月5日.* 0:30〜$/);
  });

  it("takes answers while open and before its deadline", () => {
    const poll = (deadline?: string) =>
      create(plans.PollSchema, {
        status: plans.PollStatus.OPEN,
        deadline: deadline ? fromDate(new Date(deadline)) : undefined,
      });
    expect(takesAnswers(poll(), now.getTime())).toBe(true);
    expect(takesAnswers(poll("2026-11-30T02:00:00Z"), now.getTime())).toBe(false);
    expect(
      takesAnswers(create(plans.PollSchema, { status: plans.PollStatus.CLOSED }), now.getTime()),
    ).toBe(false);
  });
});

describe("the new-poll form", () => {
  const zone = "Asia/Tokyo";
  const now = Date.UTC(2026, 11, 1, 3);
  const filled = { ...EMPTY_POLL_FORM, title: " 打ち上げ ", days: ["2026-12-05", "2026-12-06"] };

  it("says what the server would refuse, first problem first", () => {
    expect(pollFormProblem(EMPTY_POLL_FORM, zone, now)).toBe("TITLE_REQUIRED");
    expect(pollFormProblem({ ...filled, days: [] }, zone, now)).toBe("SLOTS_REQUIRED");
    const month = Array.from(
      { length: 31 },
      (_, day) => `2027-01-${String(day + 1).padStart(2, "0")}`,
    );
    expect(pollFormProblem({ ...filled, days: month }, zone, now)).toBe("TOO_MANY_SLOTS");
    expect(pollFormProblem({ ...filled, deadline: new Date(now - 1) }, zone, now)).toBe(
      "DEADLINE_INVALID",
    );
    expect(pollFormProblem(filled, zone, now)).toBeNull();
  });

  it("makes whole days, or each day at each time", () => {
    expect(toCreatePollRequest(filled, zone)).toMatchObject({
      title: "打ち上げ",
      timeZone: zone,
      openToFriends: true,
      slots: [
        { start: { case: "date", value: "2026-12-05" } },
        { start: { case: "date", value: "2026-12-06" } },
      ],
    });
    const timed = {
      ...filled,
      timed: true,
      times: [
        { start: "18:00", end: "" },
        { start: "20:00", end: "" },
      ],
    };
    expect(toCreatePollRequest(timed, zone).slots).toHaveLength(4);
  });
});
