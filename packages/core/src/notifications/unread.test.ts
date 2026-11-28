import { QueryClient } from "@tanstack/query-core";
import { create, notify } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { storeUnread } from "./cache";
import { notifyKeys } from "./keys";
import { inboxQuery, NOTHING_UNREAD, type Unread, unreadOf } from "./unread";

describe("unreadOf", () => {
  it("copies the counts the server sent, and nothing when it sent none", () => {
    const sent = create(notify.UnreadCountSchema, { total: 3, byCategory: { social: 2 } });
    const unread = unreadOf(sent);
    expect(unread).toEqual({ total: 3, byCategory: { social: 2 } });
    expect(unread.byCategory).not.toBe(sent.byCategory);
    expect(unreadOf(undefined)).toBe(NOTHING_UNREAD);
  });
});

describe("the counts an inbox page carries", () => {
  it("do not replace newer counts pushed while the page was on its way", async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData<Unread>(notifyKeys.unread, { total: 1, byCategory: {} });
    let answer: (response: notify.ListNotificationsResponse) => void = () => {};
    const client = () =>
      ({ listNotifications: () => new Promise((resolve) => (answer = resolve)) }) as never;
    const page = queryClient.fetchInfiniteQuery(
      inboxQuery(client, queryClient, { category: "", unreadOnly: false }),
    );
    // A notification arrives: the push carries the new count.
    storeUnread(queryClient, create(notify.UnreadCountSchema, { total: 2 }));
    // The page was read before it.
    answer(create(notify.ListNotificationsResponseSchema, { unread: { total: 1 } }));
    await page;
    expect(queryClient.getQueryData<Unread>(notifyKeys.unread)?.total).toBe(2);
  });

  it("are the first counts there are when none are loaded", async () => {
    const queryClient = new QueryClient();
    const client = () =>
      ({
        listNotifications: async () =>
          create(notify.ListNotificationsResponseSchema, { unread: { total: 4 } }),
      }) as never;
    await queryClient.fetchInfiniteQuery(
      inboxQuery(client, queryClient, { category: "", unreadOnly: false }),
    );
    expect(queryClient.getQueryData<Unread>(notifyKeys.unread)?.total).toBe(4);
  });
});
