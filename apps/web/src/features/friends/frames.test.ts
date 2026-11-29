import { QueryClient } from "@tanstack/react-query";
import { communityKeys } from "@tokuly/core/community";
import { searchKeys } from "@tokuly/core/search";
import { describe, expect, it } from "vitest";
import { applySocialEvent } from "./frames";

/** What only a block hides, loaded in this tab. */
function loaded() {
  const queryClient = new QueryClient();
  const results = searchKeys.results("aoi", 0, undefined, undefined);
  queryClient.setQueryData(results, { pages: [{ hits: [] }], pageParams: [""] });
  queryClient.setQueryData(communityKeys.ofUser("ex"), []);
  return { queryClient, keys: [results, communityKeys.ofUser("ex")] };
}

describe("pushes about people the viewer no longer sees", () => {
  it("a block the viewer made in another tab or on another device forgets what only a block hides", () => {
    const { queryClient, keys } = loaded();
    applySocialEvent(queryClient, { case: "blockedUserId", value: "ex" });
    for (const key of keys) expect(queryClient.getQueryData(key)).toBeUndefined();
  });

  it("an ended friendship does not: to the person blocked, a block looks like an unfriend", () => {
    const { queryClient, keys } = loaded();
    applySocialEvent(queryClient, { case: "friendRemovedUserId", value: "ex" });
    for (const key of keys) expect(queryClient.getQueryData(key)).toBeDefined();
  });
});
