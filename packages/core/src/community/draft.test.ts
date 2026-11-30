import { community } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { draftFields, draftProblems, draftTags, emptyDraft } from "./draft";

describe("a community draft", () => {
  it("becomes the request's fields, the school only for a school or a club", () => {
    const draft = {
      ...emptyDraft(),
      name: " 2年B組 ",
      handle: "Class2B",
      tags: "#文化祭 #体育祭",
      schoolName: "さくら高校",
    };
    expect(draftFields(draft)).toMatchObject({
      name: "2年B組",
      handle: "class2b",
      category: community.CommunityCategory.CLUB,
      schoolName: "さくら高校",
    });
    expect(draftTags(draft)).toEqual(["文化祭", "体育祭"]);
    expect(draftFields({ ...draft, category: community.CommunityCategory.GAME }).schoolName).toBe(
      "",
    );
  });

  it("names what is wrong before it is sent", () => {
    expect(draftProblems({ ...emptyDraft(), name: "ゲーム部" })).toEqual({});
    expect(draftProblems(emptyDraft())).toEqual({ name: "NAME_INVALID" });
    expect(draftProblems({ ...emptyDraft(), name: "x".repeat(51) }).name).toBe("NAME_INVALID");
    expect(
      draftProblems({
        ...emptyDraft(),
        name: "a",
        tags: Array.from({ length: 11 }, (_, i) => `#t${i}`).join(" "),
      }).tags,
    ).toBe("TOO_MANY_TAGS");
  });
});
