import type { InfiniteData, QueryClient } from "@tanstack/query-core";
import type { community } from "@tokuly/api";
import { changePages, forgetQueries, pushTo, pushToAll, without } from "../query";
import { threadLists } from "./cache";
import { communityKeys as keys } from "./keys";
import type { Paged } from "./queries";

type ThreadPages = InfiniteData<Paged<community.Thread> & { pinned?: community.Thread[] }>;

/**
 * The viewer blocked them: their threads leave every loaded list and an
 * open thread of theirs is gone, their replies leave every open thread, and
 * all of it is read again, with the attendees of events (what a block hides,
 * never forgotten for an unfriend: see `forgetBlockedUser` in the apps).
 */
export function forgetBlockedUserCommunity(
  queryClient: QueryClient,
  userId: string,
): Promise<void> {
  const theirs = (post: { author?: { id: string } }) => post.author?.id === userId;
  const lists = threadLists(queryClient);
  for (const key of lists)
    pushTo<ThreadPages>(queryClient, key, (data) =>
      changePages(
        changePages(data, "items", (threads) => without(threads, theirs)),
        "pinned",
        (threads) => without(threads, theirs),
      ),
    );
  pushToAll<community.Thread | null>(queryClient, keys.threadsById, (thread) =>
    theirs(thread) ? null : thread,
  );
  pushToAll<InfiniteData<Paged<community.Reply>>>(queryClient, keys.replyLists, (data) =>
    changePages(data, "items", (replies) => without(replies, theirs)),
  );
  return forgetQueries(queryClient, [
    ...lists,
    keys.threadsById,
    keys.replyLists,
    keys.ofUser(userId),
    ["community", "attendees"],
  ]);
}
