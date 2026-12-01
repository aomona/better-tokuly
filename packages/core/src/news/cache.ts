import type { QueryClient } from "@tanstack/query-core";
import type { feed } from "@tokuly/api";
import { newsKeys } from "./keys";

type ListPage = { articles: feed.NewsArticle[] };
type Pages = { pages: ListPage[] };

const isInfinite = (data: unknown): data is Pages =>
  typeof data === "object" && data !== null && Array.isArray((data as { pages?: unknown }).pages);
const isPage = (data: unknown): data is ListPage =>
  typeof data === "object" && data !== null && Array.isArray((data as ListPage).articles);

/** Applies `change` to every cached list: paged ones and single pages alike. */
function changeLists(queryClient: QueryClient, change: (page: ListPage) => ListPage): void {
  for (const [key, data] of queryClient.getQueriesData({ queryKey: newsKeys.lists })) {
    if (isInfinite(data)) queryClient.setQueryData(key, { ...data, pages: data.pages.map(change) });
    else if (isPage(data)) queryClient.setQueryData(key, change(data));
  }
}

/** Applies a change to one article wherever it is cached: every list and its own page. */
export function patchArticle(
  queryClient: QueryClient,
  articleId: string,
  update: (article: feed.NewsArticle) => feed.NewsArticle,
): void {
  changeLists(queryClient, (page) =>
    page.articles.some((article) => article.id === articleId)
      ? {
          ...page,
          articles: page.articles.map((article) =>
            article.id === articleId ? update(article) : article,
          ),
        }
      : page,
  );
  queryClient.setQueryData(
    newsKeys.article(articleId),
    (data: { article?: feed.NewsArticle } | undefined) =>
      data?.article ? { ...data, article: update(data.article) } : data,
  );
}

/** Marks an article read wherever it is cached, counting the reader once. */
export function markRead(queryClient: QueryClient, articleId: string): void {
  patchArticle(queryClient, articleId, (current) =>
    current.clicked ? current : { ...current, clicked: true, clickCount: current.clickCount + 1n },
  );
}

/** Takes an article out of every cached list (after staff removed it). */
export function dropArticle(queryClient: QueryClient, articleId: string): void {
  changeLists(queryClient, (page) =>
    page.articles.some((article) => article.id === articleId)
      ? { ...page, articles: page.articles.filter((article) => article.id !== articleId) }
      : page,
  );
  queryClient.removeQueries({ queryKey: newsKeys.article(articleId) });
}
