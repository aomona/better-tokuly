/**
 * News logic every app shares: query keys and options, the list's address
 * and its API request, the shape a list's filters give it, the tag chips,
 * the feedback toggle, and the cache edits after a read, feedback or a
 * removal. The staff tools stay in the web app.
 */
export { dropArticle, markRead, patchArticle } from "./cache";
export {
  hostOf,
  interestShare,
  type ListShape,
  listShape,
  relatedArticles,
  safeArticleUrl,
  sourceLanguages,
  tagChips,
} from "./filters";
export { newsKeys } from "./keys";
export { type NewsParams, parseNewsParams } from "./params";
export { newsQueries } from "./queries";
export { listRequest, toggledFeedback } from "./requests";
