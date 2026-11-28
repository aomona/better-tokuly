import { forgetBlockedUserCommunity } from "@tokuly/core/community/forget";
import type { ForgetBlockedUser } from "#/seams/forget-user";

/** After the viewer's block: their threads and replies leave every loaded community. */
export default ((queryClient, userId) => {
  void forgetBlockedUserCommunity(queryClient, userId);
}) satisfies ForgetBlockedUser;
