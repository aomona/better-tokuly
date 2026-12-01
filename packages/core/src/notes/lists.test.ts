import { QueryClient } from "@tanstack/query-core";
import { create, type MessageInitShape, notes } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { listKeys, notesKeys } from "./keys";
import { resetListTimeline, storeList } from "./lists";

const list = (fields: MessageInitShape<typeof notes.NoteListSchema>) =>
  create(notes.NoteListSchema, { id: "l1", name: "友達", ...fields });

describe("storeList", () => {
  it("replaces a list wherever it is cached", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(listKeys.mine, [list({}), list({ id: "l2", name: "推し" })]);
    queryClient.setQueryData(listKeys.of("u1"), [list({})]);
    queryClient.setQueryData(listKeys.followed, {
      pages: [{ lists: [list({})] }],
      pageParams: [""],
    });

    storeList(queryClient, list({ name: "親友" }));

    expect(queryClient.getQueryData<notes.NoteList>(listKeys.list("l1"))?.name).toBe("親友");
    expect(queryClient.getQueryData<notes.NoteList[]>(listKeys.mine)?.map((l) => l.name)).toEqual([
      "親友",
      "推し",
    ]);
    expect(queryClient.getQueryData<notes.NoteList[]>(listKeys.of("u1"))?.[0]?.name).toBe("親友");
    expect(
      queryClient.getQueryData<{ pages: { lists: notes.NoteList[] }[] }>(listKeys.followed)
        ?.pages[0]?.lists[0]?.name,
    ).toBe("親友");
  });

  it("ignores a missing list", () => {
    const queryClient = new QueryClient();
    storeList(queryClient, undefined);
    expect(queryClient.getQueryCache().getAll()).toEqual([]);
  });
});

describe("resetListTimeline", () => {
  it("drops what the list's timeline had loaded", async () => {
    const queryClient = new QueryClient();
    const key = notesKeys.timeline({ kind: "list", listId: "l1" });
    queryClient.setQueryData(key, { pages: [] });
    await resetListTimeline(queryClient, "l1");
    expect(queryClient.getQueryData(key)).toBeUndefined();
  });
});
