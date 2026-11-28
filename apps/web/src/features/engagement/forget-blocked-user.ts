import type { InfiniteData } from "@tanstack/react-query";
import type { engagement } from "@tokuly/api";
import { engagementKeys } from "@tokuly/core/engagement";
import { changePages, forgetQueries, pushToAll, withoutUser } from "@tokuly/core/query";
import type { ForgetBlockedUser } from "#/seams/forget-user";

/** After the viewer's block: they leave who reacted, at once, and the lists are read again. */
export default ((queryClient, userId) => {
  pushToAll<InfiniteData<engagement.ListReactionsResponse>>(
    queryClient,
    engagementKeys.reactorLists,
    (data) => changePages(data, "reactors", (reactors) => withoutUser(reactors, userId)),
  );
  void forgetQueries(queryClient, [engagementKeys.reactorLists]);
}) satisfies ForgetBlockedUser;
