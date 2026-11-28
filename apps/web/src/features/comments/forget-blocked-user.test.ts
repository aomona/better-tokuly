import { InfiniteQueryObserver, QueryClient } from "@tanstack/react-query";
import { common, create, engagement } from "@tokuly/api";
import { describe, expect, it, vi } from "vitest";
import type { ThreadPages } from "./cache";

/** The comments server, answering when the test says so. */
const lists: ((comments: engagement.Comment[]) => void)[] = [];
vi.mock("#/lib/api", () => ({
  api: () => ({
    service: () => ({
      listComments: () =>
        new Promise((resolve) =>
          lists.push((comments) =>
            resolve(create(engagement.ListCommentsResponseSchema, { comments })),
          ),
        ),
    }),
  }),
}));

const { commentClient, commentKeys } = await import("./api");
const { default: forgetBlockedUser } = await import("./forget-blocked-user");
const { journal } = await import("@tokuly/core/query");

const subject = { type: common.SubjectType.NOTE, id: "n1" };
const threadKey = commentKeys.thread(subject, engagement.CommentSort.TOP);
const comment = (id: string, by: string) =>
  create(engagement.CommentSchema, { id, text: id, author: { user: { id: by } } });
const listedIds = (queryClient: QueryClient) =>
  queryClient
    .getQueryData<ThreadPages>(threadKey)
    ?.pages.flatMap((page) => page.comments.map((item) => item.id));

describe("the viewer's block in a comment thread", () => {
  it("takes their comments out at once, and a read begun before the block does not bring them back", async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData<ThreadPages>(threadKey, {
      pages: [
        create(engagement.ListCommentsResponseSchema, {
          comments: [comment("a", "ren"), comment("b", "ex")],
        }),
      ],
      pageParams: [""],
    });
    const unwatch = new InfiniteQueryObserver(queryClient, {
      queryKey: threadKey,
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        commentClient().listComments({ subject, page: { limit: 20 } }, { signal }),
      persister: journal,
      initialPageParam: "",
      getNextPageParam: () => undefined,
      staleTime: 0,
    } as never).subscribe(() => {});
    await vi.waitFor(() => expect(lists).toHaveLength(1));

    forgetBlockedUser(queryClient, "ex");
    expect(listedIds(queryClient)).toEqual(["a"]);
    // The read begun before the block answers with their comment; the one after, without.
    lists[0]?.([comment("a", "ren"), comment("b", "ex")]);
    await vi.waitFor(() => expect(lists).toHaveLength(2));
    lists[1]?.([comment("a", "ren")]);
    await vi.waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(listedIds(queryClient)).toEqual(["a"]);
    unwatch();
  });
});
