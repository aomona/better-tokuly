import type { InfiniteData, QueryClient } from "@tanstack/query-core";
import type { identity, notes } from "@tokuly/api";
import { type ClientSource, nextCursor } from "../query";
import { listKeys, notesKeys } from "./keys";

/**
 * Note lists, the same on every app: hand-picked people whose notes make a
 * timeline, kept private or shared for others to follow.
 */

/** Limits the server enforces, so forms can say so before asking. */
export const LIST_LIMITS = { name: 50, description: 200, lists: 50, members: 500 } as const;

type Lists = ClientSource<typeof notes.NoteListService>;
type Profiles = ClientSource<typeof identity.ProfileService>;

/** What a page of `listFollowedLists` and `listListsContainingMe` share. */
type ListsPage = notes.ListFollowedListsResponse | notes.ListListsContainingMeResponse;

export const listQueries = {
  /** The lists of a person (all of them for oneself, public ones for others), in the owner's order. */
  of: (client: Lists, userId?: string) => ({
    queryKey: userId ? listKeys.of(userId) : listKeys.mine,
    queryFn: async () => (await client().listLists({ userId: userId ?? "" })).lists,
  }),
  list: (client: Lists, listId: string) => ({
    queryKey: listKeys.list(listId),
    queryFn: async () => (await client().getList({ listId })).list ?? null,
  }),
  members: (client: Lists, listId: string) => ({
    queryKey: listKeys.members(listId),
    queryFn: ({ pageParam }: { pageParam: string }) =>
      client().listListMembers({ listId, page: { cursor: pageParam, limit: 50 } }),
    initialPageParam: "",
    getNextPageParam: nextCursor,
  }),
  followed: (client: Lists) => ({
    queryKey: listKeys.followed,
    queryFn: ({ pageParam }: { pageParam: string }) =>
      client().listFollowedLists({ page: { cursor: pageParam, limit: 30 } }),
    initialPageParam: "",
    getNextPageParam: nextCursor,
  }),
  containingMe: (client: Lists) => ({
    queryKey: listKeys.containingMe,
    queryFn: ({ pageParam }: { pageParam: string }) =>
      client().listListsContainingMe({ page: { cursor: pageParam, limit: 30 } }),
    initialPageParam: "",
    getNextPageParam: nextCursor,
  }),
  /** People to add to a list, by name or handle. */
  userSearch: (client: Profiles, query: string) => ({
    queryKey: listKeys.userSearch(query),
    queryFn: async () => (await client().searchUsers({ query, page: { limit: 20 } })).results,
    enabled: query.trim().length > 0,
    staleTime: 30_000,
  }),
};

/** A list changed (or appeared): every cached copy of it takes the new state. */
export function storeList(queryClient: QueryClient, list: notes.NoteList | undefined): void {
  if (!list) return;
  queryClient.setQueryData(listKeys.list(list.id), list);
  const replace = (lists: notes.NoteList[] | undefined) =>
    lists?.map((item) => (item.id === list.id ? list : item));
  for (const query of queryClient.getQueryCache().findAll({ queryKey: ["notes", "lists", "of"] })) {
    queryClient.setQueryData<notes.NoteList[]>(query.queryKey, replace);
  }
  for (const key of [listKeys.followed, listKeys.containingMe]) {
    queryClient.setQueryData<InfiniteData<ListsPage>>(
      key,
      (data) =>
        data && {
          ...data,
          pages: data.pages.map((page) => ({ ...page, lists: replace(page.lists) ?? [] })),
        },
    );
  }
}

/** A list's members or audience changed: its timeline is read again. */
export function resetListTimeline(queryClient: QueryClient, listId: string): Promise<void> {
  return queryClient.resetQueries({ queryKey: notesKeys.timeline({ kind: "list", listId }) });
}
