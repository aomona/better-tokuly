import { formFromDraft, formProblem } from "@tokuly/core/plans";

describe("what Hermes lacks of Intl", () => {
  it("counts graphemes, as the form rules do (#1048)", () => {
    const segments = [
      ...new Intl.Segmenter("ja", { granularity: "grapheme" }).segment("家族👨‍👩‍👧"),
    ];
    expect(segments).toHaveLength(3);
    // What the new-plan screen asks as it first draws: the rules count the title's graphemes.
    const form = formFromDraft({ inviteeIds: [] }, [], "Asia/Tokyo");
    expect(formProblem(form, "Asia/Tokyo")).toBe("title");
    expect(formProblem({ ...form, title: "あ".repeat(81) }, "Asia/Tokyo")).toBe("title");
  });
});
