import { QueryClient } from "@tanstack/react-query";
import { communityKeys } from "@tokuly/core/community";
import { searchKeys } from "@tokuly/core/search";
import { describe, expect, it } from "vitest";
import { forgetBlockedUser, forgetUser } from "./forget-user";

/** What only a block hides, loaded and off screen. */
function loaded() {
  const queryClient = new QueryClient();
  const results = searchKeys.results("aoi", 0, undefined, undefined);
  queryClient.setQueryData(results, { pages: [{ hits: [] }], pageParams: [""] });
  queryClient.setQueryData(communityKeys.ofUser("ex"), []);
  return { queryClient, keys: [results, communityKeys.ofUser("ex")] };
}

describe("forgetting a person", () => {
  it("keeps what only a block hides when a friendship ends: to the person blocked, a block looks like an unfriend", () => {
    const { queryClient, keys } = loaded();
    forgetUser(queryClient, "ex");
    for (const key of keys) expect(queryClient.getQueryData(key)).toBeDefined();
  });

  it("forgets it too after the viewer's own block", () => {
    const { queryClient, keys } = loaded();
    forgetBlockedUser(queryClient, "ex");
    for (const key of keys) expect(queryClient.getQueryData(key)).toBeUndefined();
  });
});
