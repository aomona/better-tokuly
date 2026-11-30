import { ask, create, fromDate } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { countdownClock, roundFinished, roundOpensAt, stillCooling } from "./polls";

const at = 1_800_000_000_000;
const cooling = create(ask.RoundSchema, {
  state: ask.RoundState.COOLDOWN,
  nextRoundAt: fromDate(new Date(at)),
});
const active = create(ask.RoundSchema, { state: ask.RoundState.ACTIVE });

describe("compliment polls", () => {
  it("celebrate a round only when it was just finished", () => {
    expect(roundFinished(active, cooling)).toBe(true);
    expect(roundFinished(cooling, cooling)).toBe(false);
    expect(roundFinished(undefined, cooling)).toBe(false);
    expect(roundFinished(active, active)).toBe(false);
  });

  it("open the next round when the server says, or after a start found it cooling", () => {
    expect(roundOpensAt(cooling)).toBe(at);
    expect(roundOpensAt(cooling, at + 500)).toBe(at + 500);
    expect(stillCooling(cooling, at - 10_000)).toBe(at);
    expect(stillCooling(cooling, at + 1000)).toBe(at + 4000);
  });

  it("count down as a clock, never below zero", () => {
    expect(countdownClock(59_000)).toBe("00:59");
    expect(countdownClock(3_599_000)).toBe("59:59");
    expect(countdownClock(3_723_000)).toBe("1:02:03");
    expect(countdownClock(1)).toBe("00:01");
    expect(countdownClock(-5000)).toBe("00:00");
  });
});
