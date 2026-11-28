import type { InfiniteData, QueryClient } from "@tanstack/query-core";
import type { spaces } from "@tokuly/api";
import { changePages, forgetQueries, pushTo, pushToAll, withoutUser } from "../query";
import { spacesKeys } from "./keys";
import type { ParticipantPage } from "./queries";

/**
 * A friendship ended: they leave the friends shown in rooms at once, and
 * rooms and hangouts shared with friends, and who of the viewer's friends is
 * inside, are read again.
 */
export function forgetUserSpaces(queryClient: QueryClient, userId: string): Promise<void> {
  pushTo<spaces.FriendInRoom[]>(queryClient, spacesKeys.friendsInRooms, (friends) =>
    withoutUser(friends, userId),
  );
  return forgetQueries(queryClient, [
    spacesKeys.lists,
    spacesKeys.friendsInRooms,
    spacesKeys.hangouts,
    ["spaces", "space"],
    ["spaces", "hangout"],
  ]);
}

/**
 * The viewer blocked them: a block also takes them out of the viewer's rooms
 * on the server, so they leave every loaded list of people inside at once,
 * and the lists are read again.
 */
export function forgetBlockedUserSpaces(queryClient: QueryClient, userId: string): Promise<void> {
  pushToAll<InfiniteData<ParticipantPage>>(queryClient, ["spaces", "participants"], (data) =>
    changePages(data, "participants", (participants) => withoutUser(participants, userId)),
  );
  return forgetQueries(queryClient, [["spaces", "participants"]]);
}
