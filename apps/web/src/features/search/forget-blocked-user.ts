import type { InfiniteData } from "@tanstack/react-query";
import type { search } from "@tokuly/api";
import { changePages, forgetQueries, pushToAll, without } from "@tokuly/core/query";
import { searchKeys } from "@tokuly/core/search";
import type { ForgetBlockedUser } from "#/seams/forget-user";

/**
 * After the viewer's block: hits they own (them too) leave every loaded
 * result list at once, and the results and suggestions are read again.
 */
export default ((queryClient, userId) => {
  pushToAll<InfiniteData<search.SearchResponse>>(queryClient, searchKeys.resultLists, (data) =>
    changePages(data, "hits", (hits) => without(hits, (hit) => hit.owner?.id === userId)),
  );
  void forgetQueries(queryClient, [searchKeys.resultLists, searchKeys.suggestions]);
}) satisfies ForgetBlockedUser;
