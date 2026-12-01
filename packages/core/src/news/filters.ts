import type { feed } from "@tokuly/api";
import type { NewsParams } from "./params";

/** What a list's filters make of it. */
export interface ListShape {
  /** A tag or a source: the list is newest first, whatever order was asked for. */
  filtered: boolean;
  /** Any filter, a language included (a language narrows either order). */
  narrowed: boolean;
  /** The list is in the recommended order: as the API says once a page is in. */
  recommended: boolean;
}

export function listShape(params: NewsParams, firstPage?: { recommended: boolean }): ListShape {
  const filtered = Boolean(params.tag || params.source);
  return {
    filtered,
    narrowed: filtered || Boolean(params.lang),
    recommended: firstPage?.recommended ?? (!filtered && params.order !== "latest"),
  };
}

/**
 * The tag chips above a list: the chosen tag, the reader's strongest
 * interests, then what is common right now — 24 at most, each once.
 */
export function tagChips(
  chosen: string | undefined,
  tags: Pick<feed.ListNewsTagsResponse, "interests" | "popular"> | undefined,
): { tag: string; interest: boolean }[] {
  const interests = (tags?.interests ?? []).map((interest) => interest.tag);
  const names = [
    ...new Set([
      ...(chosen ? [chosen] : []),
      ...interests.slice(0, 6),
      ...(tags?.popular ?? []).map((entry) => entry.tag),
    ]),
  ].slice(0, 24);
  return names.map((tag) => ({ tag, interest: interests.includes(tag) }));
}

/** The languages the sources are in, for the language filter (worth showing from two on). */
export function sourceLanguages(
  sources: Pick<feed.NewsSource, "language">[] | undefined,
): string[] {
  return [...new Set((sources ?? []).map((source) => source.language).filter(Boolean))].sort();
}

/** The host of an address, for "read on example.com"; empty when it is not one. */
export function hostOf(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** The address of an article when it may be opened: only http(s), as it comes from a feed. */
export function safeArticleUrl(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

/** The articles to show as related: the others, four at most. */
export function relatedArticles(
  article: Pick<feed.NewsArticle, "id">,
  list: feed.NewsArticle[] | undefined,
): feed.NewsArticle[] {
  return (list ?? []).filter((candidate) => candidate.id !== article.id).slice(0, 4);
}

/** The strongest interest the API keeps: scores stay within ±20. */
const MAX_SCORE = 20;

/** How strongly the reader leans towards (or away from) a tag, from 0 to 1, for its bar. */
export function interestShare(score: number): number {
  return Math.min(1, Math.abs(score) / MAX_SCORE);
}
