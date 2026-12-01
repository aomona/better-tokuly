/**
 * Video logic every app shares: query keys, the cache edits for one video,
 * the feeds (their pages, sources and what they show), the watch page's rules
 * (where playback starts, the chapter playing, the description's links and
 * times, who may see it, why it cannot play, the thumb's count and rating), playlists'
 * names and order, playback reporting, clocks, counts and ages, and the genres.
 * The studio's rules (chapters, tags, the details draft, the filters, the audiences) are here too;
 * the player, its controls and the studio's screens stay in each app.
 */

export {
  applyVideoEvent,
  patchVideoEverywhere,
  rateVideo,
  removeVideoEverywhere,
} from "./cache";
export {
  type ChapterDraft,
  type ChapterError,
  MAX_CHAPTERS,
  MIN_CHAPTER_GAP,
  normalizeTag,
  toChapters,
  toDrafts,
  validateChapters,
  withChapterAt,
} from "./chapters";
export {
  channelVideosQuery,
  type Dismissal,
  FEED_SOURCES,
  type FeedPage,
  feedKey,
  feedQuery,
  feedVideos,
  hasUploadsQuery,
  loadFeedPage,
} from "./feeds";
export {
  formatAge,
  formatClock,
  formatCount,
  parseClock,
  parseTimeParam,
  videoIdFromInput,
} from "./format";
export { VIDEO_REREAD_KEYS, videoKeys } from "./keys";
export { CATEGORIES, categoryKey } from "./labels";
export { PlaybackReporter, type PlaybackReporterDeps } from "./playback";
export {
  FEEDS,
  type Feed,
  type FeedSearch,
  validateFeedSearch,
  validateWatchSearch,
  type WatchSearch,
} from "./search";
export {
  DESCRIPTION_MAX,
  type DetailsDraft,
  draftFrom,
  draftProblem,
  draftSignature,
  draftToUpdate,
  FILTER_STATUS,
  MAX_TAGS,
  STUDIO_FILTERS,
  type StudioFilter,
  TITLE_MAX,
  titleFromFile,
  VIDEO_VISIBILITIES,
} from "./studio";
export {
  audienceKey,
  type BlockKind,
  blockKind,
  chapterAt,
  type DescriptionPart,
  descriptionParts,
  imageUrl,
  nextInQueue,
  playlistTitle,
  startPosition,
  withRating,
} from "./watch";
