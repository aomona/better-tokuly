import { forgetBlockedUserSpaces } from "@tokuly/core/spaces/forget";
import type { ForgetBlockedUser } from "#/seams/forget-user";

/** After the viewer's block: they leave the people shown inside rooms. */
export default ((queryClient, userId) => {
  void forgetBlockedUserSpaces(queryClient, userId);
}) satisfies ForgetBlockedUser;
