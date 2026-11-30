import { create, notes } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { editChanges, editRequest } from "./edit";

const note = create(notes.NoteSchema, {
  id: "n1",
  text: "おはよう",
  contentWarning: true,
  contentWarningText: "ネタバレ",
  attachmentDetails: [{ assetId: "a1", altText: "ねこ", sensitive: false }],
});

describe("editing a note", () => {
  it("sends the new words with the attachments as they are", () => {
    expect(editRequest(note, "こんにちは", "ネタバレ")).toEqual({
      noteId: "n1",
      text: "こんにちは",
      contentWarning: true,
      contentWarningText: "ネタバレ",
      attachmentDetails: [{ assetId: "a1", altText: "ねこ", sensitive: false }],
    });
  });

  it("changes something only when the words or the warning do", () => {
    expect(editChanges(note, "おはよう", "ネタバレ")).toBe(false);
    expect(editChanges(note, "おはよう!", "ネタバレ")).toBe(true);
    expect(editChanges(note, "おはよう", "")).toBe(true);
  });
});
