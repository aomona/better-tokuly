import { create } from "@bufbuild/protobuf";
import { QueryClient } from "@tanstack/query-core";
import { feed } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { dropArticle, markRead, patchArticle } from "./cache";
import { newsKeys } from "./keys";

const article = (id: string, clicked = false) =>
  create(feed.NewsArticleSchema, { id, clicked, clickCount: 2n });

function cached() {
  const queryClient = new QueryClient();
  const list = newsKeys.list({});
  queryClient.setQueryData(list, {
    pages: [{ articles: [article("a"), article("b")] }],
    pageParams: [""],
  });
  queryClient.setQueryData(newsKeys.fresh(4), { articles: [article("a")] });
  queryClient.setQueryData(newsKeys.article("a"), { article: article("a") });
  const at = <T>(key: readonly unknown[]) => queryClient.getQueryData<T>(key);
  return { queryClient, list, at };
}

type Pages = { pages: { articles: feed.NewsArticle[] }[] };

describe("news in the cache", () => {
  it("changes an article in every list and on its own page", () => {
    const { queryClient, list, at } = cached();
    patchArticle(queryClient, "a", (current) => ({ ...current, feedback: feed.NewsFeedback.MORE }));
    expect(at<Pages>(list)?.pages[0]?.articles.map((each) => each.feedback)).toEqual([
      feed.NewsFeedback.MORE,
      feed.NewsFeedback.UNSPECIFIED,
    ]);
    expect(at<{ articles: feed.NewsArticle[] }>(newsKeys.fresh(4))?.articles[0]?.feedback).toBe(
      feed.NewsFeedback.MORE,
    );
    expect(at<{ article: feed.NewsArticle }>(newsKeys.article("a"))?.article.feedback).toBe(
      feed.NewsFeedback.MORE,
    );
  });

  it("counts a reader once when an article is read", () => {
    const { queryClient, at } = cached();
    markRead(queryClient, "a");
    markRead(queryClient, "a");
    const read = at<{ article: feed.NewsArticle }>(newsKeys.article("a"))?.article;
    expect(read?.clicked).toBe(true);
    expect(read?.clickCount).toBe(3n);
  });

  it("takes a removed article out of every list and forgets its page", () => {
    const { queryClient, list, at } = cached();
    dropArticle(queryClient, "a");
    expect(at<Pages>(list)?.pages[0]?.articles.map((each) => each.id)).toEqual(["b"]);
    expect(at<{ articles: feed.NewsArticle[] }>(newsKeys.fresh(4))?.articles).toEqual([]);
    expect(at(newsKeys.article("a"))).toBeUndefined();
  });
});
