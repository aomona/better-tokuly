import { ask, create, fromDate } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { promptTimeLeft, responseTabs } from "./prompts";

describe("prompts", () => {
  it("show the held responses' tab only while there are some", () => {
    const prompt = create(ask.PromptSchema, { heldCount: 0 });
    expect(responseTabs(prompt, "received")).toEqual(["received", "published"]);
    expect(responseTabs(create(ask.PromptSchema, { heldCount: 2 }), "received")).toEqual([
      "received",
      "published",
      "held",
    ]);
    // Emptied while it is open: the tab stays until another is chosen.
    expect(responseTabs(prompt, "held")).toHaveLength(3);
  });

  it("take responses until they close", () => {
    const now = 1_800_000_000_000;
    const closesAt = fromDate(new Date(now + 3_600_000));
    expect(promptTimeLeft(create(ask.PromptSchema, { open: true, closesAt }), now)).toBe(3_600_000);
    expect(promptTimeLeft(create(ask.PromptSchema, { open: false, closesAt }), now)).toBe(0);
    expect(
      promptTimeLeft(
        create(ask.PromptSchema, { open: true, closesAt: fromDate(new Date(now - 1)) }),
        now,
      ),
    ).toBe(0);
  });
});
