import type { NewsParams } from "./params";

/** Query keys of the news half of the feed domain. Every list sits under `lists`. */
export const newsKeys = {
  all: ["feed", "news"] as const,
  lists: ["feed", "news", "list"] as const,
  list: (params: NewsParams) =>
    [
      "feed",
      "news",
      "list",
      params.order ?? "recommended",
      params.tag ?? "",
      params.source ?? "",
      params.lang ?? "",
    ] as const,
  fresh: (limit: number) => ["feed", "news", "list", "fresh", limit] as const,
  related: (tag: string) => ["feed", "news", "list", "related", tag] as const,
  article: (articleId: string) => ["feed", "news", "article", articleId] as const,
  tags: ["feed", "news", "tags"] as const,
  sources: ["feed", "news", "sources"] as const,
  training: ["feed", "news", "training"] as const,
  admin: { sources: ["feed", "news", "admin", "sources"] as const },
};
