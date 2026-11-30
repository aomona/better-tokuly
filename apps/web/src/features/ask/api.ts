import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { ask } from "@tokuly/api";
import {
  boxQueries,
  flameQueries,
  promptQueries,
  refreshPrompt,
  rememberFlame,
} from "@tokuly/core/ask";
import { api } from "#/lib/api";

export const boxClient = () => api().service(ask.QuestionBoxService);
export const promptClient = () => api().service(ask.PromptService);
export const complimentClient = () => api().service(ask.ComplimentService);

// ───────────────────────────── Question box ─────────────────────────────

export function useSettings() {
  return useQuery(boxQueries.settings(boxClient));
}

/** A person's box as the viewer sees it; `null` when there is none to show (no such person, or a block). */
export function useBox(user: string | undefined) {
  return useQuery({ ...boxQueries.box(boxClient, user ?? ""), enabled: Boolean(user) });
}

export function useInboxCounts(enabled = true) {
  return useQuery({ ...boxQueries.counts(boxClient), enabled });
}

export function useInbox(folder: ask.QuestionFolder) {
  return useInfiniteQuery(boxQueries.inbox(boxClient, folder));
}

export function useAskedQuestions() {
  return useInfiniteQuery(boxQueries.asked(boxClient));
}

/** Someone's Q&A page. */
export function useAnswers(user: string | undefined) {
  return useInfiniteQuery({
    ...boxQueries.answers(boxClient, user ?? ""),
    enabled: Boolean(user),
  });
}

export function useQuestion(id: string) {
  return useQuery(boxQueries.question(boxClient, id));
}

export function useSenderBlocks() {
  return useInfiniteQuery(boxQueries.blocks(boxClient));
}

// ───────────────────────────── Prompts ─────────────────────────────

/** A person's prompts: the viewer's own when `user` is empty. */
export function usePromptsOf(user: string, enabled = true) {
  return useInfiniteQuery({ ...promptQueries.of(promptClient, user), enabled });
}

export function useFriendPrompts() {
  return useInfiniteQuery(promptQueries.friends(promptClient));
}

export function usePrompt(id: string) {
  return useQuery(promptQueries.prompt(promptClient, id));
}

export function usePromptResponses(promptId: string, filter: ask.ResponseFilter, enabled: boolean) {
  return useInfiniteQuery({ ...promptQueries.responses(promptClient, promptId, filter), enabled });
}

export { refreshPrompt };

// ───────────────────────────── Compliment polls ─────────────────────────────

export function useFlames() {
  return useInfiniteQuery(flameQueries.flames(complimentClient));
}

export function useFlameSummary(enabled = true) {
  return useQuery({ ...flameQueries.summary(complimentClient), enabled });
}

export function useTopFlames() {
  return useQuery(flameQueries.top(complimentClient));
}

export { rememberFlame };

/**
 * What waits in the question box and the flames inbox, for a badge on the
 * way in. With `enabled` off nothing is asked and the count is 0.
 */
export function useAskBadge(enabled = true): number {
  const counts = useInboxCounts(enabled).data;
  const flames = useFlameSummary(enabled).data;
  return (counts?.unread ?? 0) + (flames?.unseen ?? 0);
}
