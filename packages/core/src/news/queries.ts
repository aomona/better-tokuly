import { feed } from "@tokuly/api";
import { type ClientSource, nextCursor } from "../query";
import { newsKeys } from "./keys";
import type { NewsParams } from "./params";
import { listRequest } from "./requests";

type News = ClientSource<typeof feed.NewsService>;

/** Query options of the news. Each app adds its hooks around them. */
export const newsQueries = {
  /** A list in the order and with the filters of `params`, page by page. */
  list: (client: News, params: NewsParams, pageSize: number) => ({
    queryKey: newsKeys.list(params),
    queryFn: ({ pageParam, signal }: { pageParam: string; signal: AbortSignal }) =>
      client().listNews(listRequest(params, pageParam, pageSize), { signal }),
    initialPageParam: "",
    getNextPageParam: nextCursor,
  }),

  /** The newest articles, for a short block on another screen. */
  fresh: (client: News, limit: number) => ({
    queryKey: newsKeys.fresh(limit),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      client().listNews({ page: { limit }, order: feed.NewsOrder.LATEST }, { signal }),
    staleTime: 60_000,
  }),

  /** A few articles carrying `tag`, for "related" under an article. */
  related: (client: News, tag: string) => ({
    queryKey: newsKeys.related(tag),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      client().listNews({ tag, page: { limit: 6 } }, { signal }),
    enabled: Boolean(tag),
    staleTime: 60_000,
  }),

  article: (client: News, articleId: string) => ({
    queryKey: newsKeys.article(articleId),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      client().getNewsArticle({ articleId }, { signal }),
  }),

  /** The reader's interests and the tags most common among recent articles. */
  tags: (client: News, limit: number) => ({
    queryKey: [...newsKeys.tags, limit] as const,
    queryFn: ({ signal }: { signal: AbortSignal }) => client().listNewsTags({ limit }, { signal }),
  }),

  /** The sources articles come from. */
  sources: (client: News) => ({
    queryKey: newsKeys.sources,
    queryFn: ({ signal }: { signal: AbortSignal }) => client().listNewsSources({}, { signal }),
    staleTime: 5 * 60_000,
  }),

  /** Whether the signed-in reader lets their clicks train the recommendations; `null` if the server sent none. */
  training: (client: News) => ({
    queryKey: newsKeys.training,
    queryFn: async ({ signal }: { signal: AbortSignal }) =>
      (await client().getNewsTrainingConsent({}, { signal })).consent ?? null,
  }),
};
