import type { QueryClient } from "@tanstack/query-core";
import type { notify } from "@tokuly/api";
import { type ClientSource, journal, pushAfter } from "../query";
import type { InboxFilter } from "./inbox-cache";
import { PAGE_SIZE } from "./inbox-cache";
import { notifyKeys } from "./keys";

/** Unread inbox entries: in total and per category (absent = 0). The app's badges follow it. */
export interface Unread {
  total: number;
  byCategory: Record<string, number>;
}

export const NOTHING_UNREAD: Unread = { total: 0, byCategory: {} };

export function unreadOf(unread: notify.UnreadCount | undefined): Unread {
  return unread ? { total: unread.total, byCategory: { ...unread.byCategory } } : NOTHING_UNREAD;
}

/** The unread counts. Fetched once; every inbox response and realtime event then carries them. */
export function unreadQuery(client: ClientSource<typeof notify.InboxService>) {
  return {
    queryKey: notifyKeys.unread,
    queryFn: async ({ signal }: { signal: AbortSignal }) =>
      unreadOf((await client().getUnreadCount({}, { signal })).unread),
    staleTime: Number.POSITIVE_INFINITY,
    persister: journal,
  };
}

/**
 * Query options of one view of the inbox (a filter tab), newest first, paged.
 * Every page carries the unread counts; they reach the badge as a read that
 * is not the counts' own (`pushAfter`): counts pushed while the page was on
 * its way are newer and stay. A page that was cancelled writes nothing.
 */
export function inboxQuery(
  client: ClientSource<typeof notify.InboxService>,
  queryClient: QueryClient,
  filter: InboxFilter,
) {
  return {
    queryKey: notifyKeys.inboxList(filter),
    queryFn: async ({ pageParam, signal }: { pageParam: string; signal: AbortSignal }) => {
      let response: notify.ListNotificationsResponse | undefined;
      await pushAfter<Unread>(queryClient, notifyKeys.unread, async () => {
        response = await client().listNotifications(
          {
            page: { cursor: pageParam, limit: PAGE_SIZE },
            category: filter.category,
            unreadOnly: filter.unreadOnly,
          },
          { signal },
        );
        const unread = response.unread;
        return unread && (() => unreadOf(unread));
      });
      const answer = response as notify.ListNotificationsResponse;
      // No counts loaded yet: the page's are the first there are.
      if (answer.unread && !queryClient.getQueryData(notifyKeys.unread))
        queryClient.setQueryData(notifyKeys.unread, unreadOf(answer.unread));
      return answer;
    },
    initialPageParam: "",
    getNextPageParam: (last: notify.ListNotificationsResponse) =>
      last.page?.nextCursor || undefined,
  };
}
