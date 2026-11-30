import type { QueryClient } from "@tanstack/query-core";
import { ask, toMillis } from "@tokuly/api";
import type { ClientSource } from "../query";
import { askKeys } from "./keys";
import { PAGE_SIZE } from "./queries";

type Prompts = ClientSource<typeof ask.PromptService>;

/**
 * Prompts (お題), the same on every app: a question someone asks all their
 * friends for a while. Responses reach only its owner, who may publish some
 * for the friends to read; responses from people the owner blocked wait
 * apart ("held") until released.
 */

/** The longest prompt, in characters. */
export const PROMPT_MAX = 100;

/** How long a prompt takes responses, by the key of its label (`prompts.form.durations.*`). */
export const PROMPT_DURATIONS = {
  h1: 3600,
  h6: 6 * 3600,
  h24: 24 * 3600,
  d3: 3 * 86_400,
  d7: 7 * 86_400,
} as const;
export type PromptDuration = keyof typeof PROMPT_DURATIONS;

/** The owner's lists of responses, by the key of their tab (`prompts.page.tabs.*`). */
export const RESPONSE_FILTERS = {
  received: ask.ResponseFilter.RECEIVED,
  published: ask.ResponseFilter.PUBLISHED,
  held: ask.ResponseFilter.HELD,
} as const;
export type ResponseTab = keyof typeof RESPONSE_FILTERS;

/** The owner's tabs: held responses only while there are some (or that tab is open). */
export function responseTabs(prompt: ask.Prompt, open: ResponseTab): ResponseTab[] {
  return prompt.heldCount > 0 || open === "held"
    ? ["received", "published", "held"]
    : ["received", "published"];
}

/** How long a prompt still takes responses; 0 once it does not. */
export function promptTimeLeft(prompt: ask.Prompt, nowMs = Date.now()): number {
  return prompt.open ? Math.max(0, toMillis(prompt.closesAt) - nowMs) : 0;
}

const pages = {
  initialPageParam: "",
  getNextPageParam: (page: { page?: { nextCursor: string; hasMore: boolean } }) =>
    page.page?.hasMore ? page.page.nextCursor : undefined,
};
const pageOf = (cursor: string) => ({ cursor, limit: PAGE_SIZE });

export const promptQueries = {
  /** A person's prompts (`""`: the viewer's own), newest first, in pages. */
  of: (client: Prompts, user: string) => ({
    queryKey: askKeys.promptsOf(user),
    queryFn: ({ pageParam }: { pageParam: string }) =>
      client().listPrompts({ user, page: pageOf(pageParam) }),
    ...pages,
  }),
  /** The prompts friends are collecting responses for. */
  friends: (client: Prompts) => ({
    queryKey: askKeys.friendPrompts,
    queryFn: ({ pageParam }: { pageParam: string }) =>
      client().listFriendPrompts({ page: pageOf(pageParam) }),
    ...pages,
  }),
  /** One prompt, with the viewer's own response to it if they sent one. */
  prompt: (client: Prompts, promptId: string) => ({
    queryKey: askKeys.prompt(promptId),
    queryFn: () => client().getPrompt({ promptId }),
  }),
  /** The owner's responses of one tab. Listing the received ones marks them seen. */
  responses: (client: Prompts, promptId: string, filter: ask.ResponseFilter) => ({
    queryKey: askKeys.responses(promptId, filter),
    queryFn: ({ pageParam }: { pageParam: string }) =>
      client().listPromptResponses({ promptId, filter, page: pageOf(pageParam) }),
    ...pages,
  }),
  /** The responses the owner published, as their friends read them. */
  published: (client: Prompts, promptId: string) => ({
    queryKey: [...askKeys.responsesAll(promptId), "page"] as const,
    queryFn: ({ pageParam }: { pageParam: string }) =>
      client().listPublishedResponses({ promptId, page: pageOf(pageParam) }),
    ...pages,
  }),
};

/** After a change to a prompt or its responses: it, its responses and every list of prompts. */
export async function refreshPrompt(queryClient: QueryClient, promptId: string): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: askKeys.prompt(promptId) }),
    queryClient.invalidateQueries({ queryKey: askKeys.responsesAll(promptId) }),
    queryClient.invalidateQueries({ queryKey: askKeys.promptsAll }),
  ]);
}
