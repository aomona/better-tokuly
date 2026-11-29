import type { QueryClient } from "@tanstack/query-core";
import type { engagement } from "@tokuly/api";
import { pushAfter } from "../query";
import { engagementKeys } from "./keys";
import { type Engagement, reactionFields, type Subject } from "./model";

/**
 * The answer to the caller's change of their reactions, over the guess the
 * controls showed at once (`withReactionChange`). Pass `request` as it is
 * sent, and `before`, what the subject held before the guess. The answer's
 * reactions are written, and then the counts pushed while it was on its way
 * (`pushAfter`: an answer is a read), so they are not undone. A refusal puts
 * back `before` with those pushes on top, and is thrown on.
 */
export async function answerReaction(
  queryClient: QueryClient,
  subject: Subject,
  before: Engagement | null | undefined,
  request: Promise<{ reactions?: engagement.ReactionSummary }>,
): Promise<void> {
  await pushAfter<Engagement | null>(queryClient, engagementKeys.subject(subject), async () => {
    try {
      const { reactions } = await request;
      return (current) => ({ ...current, ...reactionFields(reactions) });
    } catch {
      return before ? () => before : undefined;
    }
  });
  await request;
}
