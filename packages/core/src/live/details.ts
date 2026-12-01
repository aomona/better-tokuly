import { common, live, video } from "@tokuly/api";

/**
 * What a stream is set up with besides its words and audience, as every app
 * offers it (the web's stream form, the studio's dialogs): its genre, its
 * tags as typed, and the delivery options' defaults. `CreateStreamRequest`
 * and `UpdateStreamRequest` say what the server keeps fixed once on air.
 */

const { VideoCategory } = video;

/** The genres a stream can have, in the order menus list them. `key` is `category.<key>` in `live`'s strings. */
export const STREAM_CATEGORIES: { value: video.VideoCategory; key: string; emoji: string }[] = [
  { value: VideoCategory.GAMING, key: "gaming", emoji: "🎮" },
  { value: VideoCategory.TALK, key: "talk", emoji: "💬" },
  { value: VideoCategory.MUSIC, key: "music", emoji: "🎵" },
  { value: VideoCategory.ENTERTAINMENT, key: "entertainment", emoji: "🎉" },
  { value: VideoCategory.DAILY_LIFE, key: "dailyLife", emoji: "☀️" },
  { value: VideoCategory.TRAVEL, key: "travel", emoji: "✈️" },
  { value: VideoCategory.FOOD, key: "food", emoji: "🍜" },
  { value: VideoCategory.SPORTS, key: "sports", emoji: "⚽" },
  { value: VideoCategory.EDUCATION, key: "education", emoji: "📚" },
  { value: VideoCategory.TECH, key: "tech", emoji: "💻" },
  { value: VideoCategory.ART, key: "art", emoji: "🎨" },
  { value: VideoCategory.PETS, key: "pets", emoji: "🐾" },
  { value: VideoCategory.NEWS, key: "news", emoji: "📰" },
  { value: VideoCategory.OTHER, key: "other", emoji: "✨" },
];

export function streamCategoryOf(category: video.VideoCategory) {
  return STREAM_CATEGORIES.find((entry) => entry.value === category);
}

/** Tags as typed (`#雑談, ゲーム 初見`): split on commas, 、 and spaces, without `#`. */
export function parseStreamTags(text: string): string[] {
  return text
    .split(/[,、\s]+/)
    .map((tag) => tag.replace(/^[#＃]/, "").trim())
    .filter(Boolean);
}

/** The delivery options a new stream starts with, as the server's defaults (all on). */
export const DELIVERY_DEFAULTS = {
  lowLatency: true,
  dvrEnabled: true,
  autoArchive: true,
  autoStart: true,
  giftsEnabled: true,
} as const;

/** Who can watch a stream, from widest to narrowest. `visibility.<key>` is its name, `visibility.<key>Hint` what it means. */
export const STREAM_VISIBILITIES: { value: common.Visibility; key: string }[] = [
  { value: common.Visibility.PUBLIC, key: "public" },
  { value: common.Visibility.NO_FEED, key: "noFeed" },
  { value: common.Visibility.UNLISTED, key: "unlisted" },
  { value: common.Visibility.FOLLOWERS, key: "followers" },
  { value: common.Visibility.FRIENDS, key: "friends" },
  { value: common.Visibility.CLOSE_FRIENDS, key: "closeFriends" },
  { value: common.Visibility.CIRCLE, key: "circle" },
  { value: common.Visibility.PRIVATE, key: "private" },
];

/** Whether anyone with the link may watch (what a clip can be cut from). */
export function isOpenStreamVisibility(visibility: common.Visibility): boolean {
  return (
    visibility === common.Visibility.PUBLIC ||
    visibility === common.Visibility.NO_FEED ||
    visibility === common.Visibility.UNLISTED
  );
}

/** `endReason.<key>` says why a stream ended. */
export const STREAM_END_REASON_KEYS: Partial<Record<live.EndReason, string>> = {
  [live.EndReason.STREAMER]: "streamer",
  [live.EndReason.ENCODER_GONE]: "encoderGone",
  [live.EndReason.TOO_LONG]: "tooLong",
  [live.EndReason.RAID]: "raid",
  [live.EndReason.REMOVED]: "removed",
};
