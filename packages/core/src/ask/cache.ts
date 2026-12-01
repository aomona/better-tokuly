import type { InfiniteData, QueryClient, QueryKey } from "@tanstack/query-core";
import { ask } from "@tokuly/api";
import { pushTo, pushToAll, reread } from "../query";
import { askKeys } from "./keys";

/**
 * The question box in the query cache: counts a response carried, questions
 * leaving or joining the loaded inbox, what to read again after a change, and
 * what a pushed `AskEvent` changes. Every change goes through the journal
 * (`pushTo`, `docs/domains/realtime.md#client-contract` rule 2), so a read in flight does
 * not undo it (a new question does not drop out of the inbox and the badge);
 * what only has to be read again is `reread`.
 */

type Paged<T> = InfiniteData<T, string>;

/**
 * Puts `value` under `key` through the journal, so that a read of it in flight
 * lands with it; when nothing is loaded there yet, it is what the cache holds.
 */
function pushOrSeed<T extends object>(queryClient: QueryClient, key: QueryKey, value: T): void {
  pushTo<T>(queryClient, key, () => value);
  if (queryClient.getQueryData(key) === undefined) queryClient.setQueryData(key, value);
}

/** Puts the counts a response carried into the cache (the badge and the tabs read them). */
export function rememberCounts(
  queryClient: QueryClient,
  counts: ask.InboxCounts | undefined,
): void {
  if (counts) pushOrSeed(queryClient, askKeys.counts, counts);
}

/** Takes a question out of every loaded inbox folder at once, so the row leaves under the finger. */
export function dropFromInbox(queryClient: QueryClient, questionId: string): void {
  pushToAll<Paged<ask.ListInboxResponse>>(queryClient, askKeys.inboxAll, (data) =>
    data.pages.some((page) => page.questions.some((question) => question.id === questionId))
      ? {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            questions: page.questions.filter((question) => question.id !== questionId),
          })),
        }
      : data,
  );
}

/** A question that just arrived goes on top of the loaded inbox. */
export function addToInbox(queryClient: QueryClient, question: ask.Question): void {
  pushTo<Paged<ask.ListInboxResponse>>(
    queryClient,
    askKeys.inbox(ask.QuestionFolder.INBOX),
    (data) => {
      if (
        !data.pages[0] ||
        data.pages.some((page) => page.questions.some((known) => known.id === question.id))
      )
        return data;
      const [first, ...rest] = data.pages;
      return { ...data, pages: [{ ...first, questions: [question, ...first.questions] }, ...rest] };
    },
  );
}

/** After anything that changed where questions sit: lists and counts are read again. */
export function refreshInbox(queryClient: QueryClient): void {
  void reread(queryClient, [askKeys.inboxAll, askKeys.counts]);
}

/** After an answer appeared, changed or went away. */
export function refreshAnswers(queryClient: QueryClient, question?: ask.Question): void {
  refreshInbox(queryClient);
  void reread(queryClient, [askKeys.answersAll]);
  if (question) rememberQuestion(queryClient, question);
}

/** A question as the server just returned or pushed it, on its own page. */
function rememberQuestion(queryClient: QueryClient, question: ask.Question): void {
  pushOrSeed(queryClient, askKeys.question(question.id), question);
}

/**
 * Applies a realtime `AskEvent` to what the app holds. Nothing is announced
 * here: each of these also arrives as a notification.
 */
export function applyAskEvent(queryClient: QueryClient, event: ask.AskEvent["event"]): void {
  switch (event.case) {
    case "questionReceived": {
      rememberCounts(queryClient, event.value.counts);
      if (event.value.question) addToInbox(queryClient, event.value.question);
      break;
    }
    case "questionAnswered": {
      const question = event.value.question;
      if (question) rememberQuestion(queryClient, question);
      void reread(queryClient, [askKeys.asked]);
      break;
    }
    case "flameReceived": {
      const unseen = event.value.unseen;
      pushTo<ask.FlameSummary>(queryClient, askKeys.flameSummary, (known) => ({
        ...known,
        unseen,
      }));
      void reread(queryClient, [askKeys.flameSummary, askKeys.flames, askKeys.topFlames]);
      break;
    }
    case "promptResponseReceived": {
      const promptId = event.value.prompt?.id ?? event.value.response?.promptId;
      if (!promptId) break;
      void reread(queryClient, [
        askKeys.prompt(promptId),
        askKeys.responsesAll(promptId),
        askKeys.promptsAll,
      ]);
      break;
    }
    default:
      break;
  }
}
