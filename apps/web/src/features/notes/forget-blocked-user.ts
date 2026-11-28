import type { InfiniteData } from "@tanstack/react-query";
import type { common } from "@tokuly/api";
import { changePages, pushToAll, without } from "@tokuly/core/query";
import type { ForgetBlockedUser } from "#/seams/forget-user";

/**
 * After the viewer's block: they leave who liked or renoted a note at once
 * (`forgetUser` reads the lists again).
 */
export default ((queryClient, userId) => {
  for (const people of [
    ["notes", "likers"],
    ["notes", "renoters"],
  ])
    pushToAll<InfiniteData<{ users: common.UserSummary[] }>>(queryClient, people, (data) =>
      changePages(data, "users", (users) => without(users, (user) => user.id === userId)),
    );
}) satisfies ForgetBlockedUser;
