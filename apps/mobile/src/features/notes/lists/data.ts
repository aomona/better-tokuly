import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { identity } from "@tokuly/api";
import { listQueries } from "@tokuly/core/notes";
import { api } from "#/lib/api";
import { listClient } from "../data";

/** Note lists on the phone: the queries are `@tokuly/core/notes`'s, as on the web. */
const profileClient = () => api().service(identity.ProfileService);

/** The lists of a person: all of them for oneself, the public ones for others. */
export const useLists = (userId?: string) => useQuery(listQueries.of(listClient, userId));

export const useListMembers = (listId: string) =>
  useInfiniteQuery(listQueries.members(listClient, listId));

export const useFollowedLists = () => useInfiniteQuery(listQueries.followed(listClient));

export const useListsContainingMe = () => useInfiniteQuery(listQueries.containingMe(listClient));

/** People to put on a list, by name or handle. */
export const useUserSearch = (query: string) =>
  useQuery(listQueries.userSearch(profileClient, query));
