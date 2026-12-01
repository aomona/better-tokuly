import { type QueryClient, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { feed } from "@tokuly/api";
import { markRead, newsKeys, newsQueries, patchArticle } from "@tokuly/core/news";
import { toast } from "sonner";
import { api } from "#/lib/api";
import { errorMessage } from "#/lib/errors";

export const newsClient = () => api().service(feed.NewsService);
export const newsAdminClient = () => api().service(feed.NewsAdminService);

/** The sources articles come from (for filters and the sources page). */
export const useNewsSources = () => useQuery(newsQueries.sources(newsClient));

/** The reader's interests and the tags most common among recent articles. */
export const useNewsTags = (limit = 20) => useQuery(newsQueries.tags(newsClient, limit));

/** Whether the signed-in reader lets their clicks train the recommendations. */
export const useNewsTrainingConsent = () => useQuery(newsQueries.training(newsClient));

// ───────────────────────────── Reading and feedback ─────────────────────────────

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
  newsClient()
    .recordNewsClick({ articleId: article.id })
    .then(() => {
      if (first) void queryClient.invalidateQueries({ queryKey: newsKeys.tags });
    })
    .catch(() => {});
}

/** "More like this" / "less like this"; choosing the current answer again takes it back. Shows at once, rolls back on failure. */
export function useFeedback() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { article: feed.NewsArticle; feedback: feed.NewsFeedback }) =>
      newsClient().sendNewsFeedback({ articleId: input.article.id, feedback: input.feedback }),
    onMutate: ({ article, feedback }) => {
      patchArticle(queryClient, article.id, (current) => ({ ...current, feedback }));
      return { before: article.feedback };
    },
    onError: (error, { article }, context) => {
      patchArticle(queryClient, article.id, (current) => ({
        ...current,
        feedback: context?.before ?? feed.NewsFeedback.UNSPECIFIED,
      }));
      toast.error(errorMessage(error, { namespace: "news" }));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: newsKeys.tags }),
  });
}
