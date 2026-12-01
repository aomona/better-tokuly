import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { identity, notes } from "@tokuly/api";
import { listKeys, listQueries } from "@tokuly/core/notes";
import { api } from "#/lib/api";

/** Lists on the web: the keys, queries and cache edits are `@tokuly/core/notes`. */
export { LIST_LIMITS, resetListTimeline, storeList } from "@tokuly/core/notes";

export const listClient = () => api().service(notes.NoteListService);
export const antennaClient = () => api().service(notes.AntennaService);
const profileClient = () => api().service(identity.ProfileService);

export const useLists = (userId?: string) => useQuery(listQueries.of(listClient, userId));

export const useList = (listId: string) => useQuery(listQueries.list(listClient, listId));

export const useListMembers = (listId: string) =>
  useInfiniteQuery(listQueries.members(listClient, listId));

export const useFollowedLists = (enabled = true) =>
  useInfiniteQuery({ ...listQueries.followed(listClient), enabled });

export const useListsContainingMe = (enabled = true) =>
  useInfiniteQuery({ ...listQueries.containingMe(listClient), enabled });

export const useUserSearch = (query: string) =>
  useQuery(listQueries.userSearch(profileClient, query));

export function useAntennas() {
  return useQuery({
    queryKey: listKeys.antennas,
    queryFn: async () => (await antennaClient().listAntennas({})).antennas,
  });
}

export function useAntenna(antennaId: string) {
  return useQuery({
    queryKey: listKeys.antenna(antennaId),
    queryFn: async () => (await antennaClient().getAntenna({ antennaId })).antenna ?? null,
  });
}
