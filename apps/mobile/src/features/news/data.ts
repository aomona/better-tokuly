import { type QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { feed } from "@tokuly/api";
import { markRead, newsKeys, newsQueries, patchArticle } from "@tokuly/core/news";
import { Alert } from "react-native";
import { type Account, currentAccount, isActive } from "#/features/session/account";
import { api } from "#/lib/api";
import { errorMessage } from "#/lib/errors";
import i18n from "#/lib/i18n";

/**
 * The news in the query cache. The keys, query options and cache edits are
 * `@tokuly/core/news`; this file wires them to the phone's API client
 * (`api()` when called: whoever is signed in now).
 */
export const newsClient = () => api().service(feed.NewsService);

/** Strings of this area (`@tokuly/i18n`). */
export const NS = "news";

/** The sources articles come from (for the filters and the sources screen). */
export const useNewsSources = () => useQuery(newsQueries.sources(newsClient));

/** The reader's interests and the tags most common among recent articles. */
export const useNewsTags = (limit = 20) => useQuery(newsQueries.tags(newsClient, limit));

/** Whether the signed-in reader lets their clicks train the recommendations (`available`: not for minors). */
export const useNewsTrainingConsent = () => useQuery(newsQueries.training(newsClient));

/**
 * Sends one request as the account signed in when it was asked, through
 * that account's own client, and hands back its answer — or its refusal —
 * only while that account still is (`undefined` otherwise: whoever took
 * over sees nothing of it; README, "Accounts").
 */
export async function asAccount<T>(send: (account: Account) => Promise<T>): Promise<T | undefined> {
  const account = currentAccount();
  if (!account) return undefined;
  try {
    const answer = await send(account);
    return isActive(account) ? answer : undefined;
  } catch (error) {
    if (isActive(account)) throw error;
    return undefined;
  }
}

/** The news service of the account a write is sent as. */
const newsOf = (account: Account) => account.api.service(feed.NewsService);

/**
 * Tells the API that the reader opened an article. The first time, it raises
 * their interest in the article's tags; the lists mark it as read at once.
 * Failing to record is not the reader's problem: nothing is shown.
 */
export function recordClick(
  queryClient: QueryClient,
  article: Pick<feed.NewsArticle, "id" | "clicked">,
): void {
  const first = !article.clicked;
  markRead(queryClient, article.id);
  asAccount((account) => newsOf(account).recordNewsClick({ articleId: article.id }))
    .then((answer) => {
      if (answer && first) void queryClient.invalidateQueries({ queryKey: newsKeys.tags });
    })
    .catch(() => {});
}

/**
 * "More like this" / "less like this"; choosing the current answer again
 * takes it back. Shows at once and rolls back on failure — unless the
 * account switched meanwhile: its cache is gone with it.
 */
export function useFeedback() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { article: feed.NewsArticle; feedback: feed.NewsFeedback }) =>
      asAccount((account) =>
        newsOf(account).sendNewsFeedback({
          articleId: input.article.id,
          feedback: input.feedback,
        }),
      ),
    onMutate: ({ article, feedback }) => {
      patchArticle(queryClient, article.id, (current) => ({ ...current, feedback }));
      return { before: article.feedback };
    },
    onError: (error, { article }, context) => {
      patchArticle(queryClient, article.id, (current) => ({
        ...current,
        feedback: context?.before ?? feed.NewsFeedback.UNSPECIFIED,
      }));
      Alert.alert(errorMessage(error, { namespace: NS }));
    },
    onSuccess: (answer) => {
      if (answer) void queryClient.invalidateQueries({ queryKey: newsKeys.tags });
    },
  });
}

/**
 * Starts the recommendations over (and forgets the reads with
 * `clearHistory`). Everything of the news is read again once it is done —
 * unless the account switched meanwhile: its cache is gone with it.
 */
export function useResetInterests() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (clearHistory: boolean) =>
      asAccount((account) => newsOf(account).resetNewsInterests({ clearHistory })),
    onSuccess: (answer) => {
      if (!answer) return;
      Alert.alert(i18n.t("news:interests.resetDone"));
      void queryClient.invalidateQueries({ queryKey: newsKeys.all });
    },
    onError: (error) => Alert.alert(errorMessage(error, { namespace: NS })),
  });
}

/** Turns the training of the recommendations on or off for the account that asked. */
export function useSetTrainingConsent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enabled: boolean) =>
      asAccount((account) => newsOf(account).setNewsTrainingConsent({ enabled })),
    onSuccess: (answer) => {
      if (answer) queryClient.setQueryData(newsKeys.training, answer.consent ?? null);
    },
    onError: (error) => Alert.alert(errorMessage(error, { namespace: NS })),
  });
}
