import type { engagement } from "@tokuly/api";
import { changePages, forgetQueries, pushToAll, without } from "@tokuly/core/query";
import type { ForgetBlockedUser } from "#/seams/forget-user";
import { commentKeys } from "./api";
import type { ReplyPages, ThreadPages } from "./cache";

/**
 * After the viewer's block: their comments and replies leave every loaded
 * thread at once (counts follow with the read again), a comment a link
 * pointed at is gone when it or what it answers is theirs, and the threads,
 * replies and received comments are read again.
 */
export default ((queryClient, userId) => {
  const theirs = (comment: engagement.Comment) => comment.author?.user?.id === userId;
  pushToAll<ThreadPages>(queryClient, commentKeys.threads, (data) =>
    changePages(data, "comments", (comments) => without(comments, theirs)),
  );
  pushToAll<ReplyPages>(queryClient, commentKeys.replyLists, (data) =>
    changePages(data, "replies", (replies) => without(replies, theirs)),
  );
  pushToAll<engagement.GetCommentResponse | null>(queryClient, commentKeys.focusedAll, (focused) =>
    [focused.comment, focused.parent].some((comment) => comment && theirs(comment))
      ? null
      : focused,
  );
  void forgetQueries(queryClient, [
    commentKeys.threads,
    commentKeys.replyLists,
    commentKeys.focusedAll,
    commentKeys.received,
  ]);
}) satisfies ForgetBlockedUser;
