import { common, video } from "@tokuly/api";
import { type ChapterDraft, toChapters, toDrafts, validateChapters } from "./chapters";

const { VideoStatus } = video;
const { Visibility } = common;

export const MAX_TAGS = 20;
export const TITLE_MAX = 100;
export const DESCRIPTION_MAX = 5000;

/** A file name without its extension, as a first title. */
export function titleFromFile(name: string): string {
  return name
    .replace(/\.[A-Za-z0-9]{2,5}$/, "")
    .replace(/[_-]+/g, " ")
    .trim()
    .slice(0, TITLE_MAX);
}

/** The states the studio's video list filters by; `all` is every state. */
export const STUDIO_FILTERS = ["all", "published", "scheduled", "draft"] as const;
export type StudioFilter = (typeof STUDIO_FILTERS)[number];

export const FILTER_STATUS: Record<StudioFilter, video.VideoStatus> = {
  all: VideoStatus.UNSPECIFIED,
  published: VideoStatus.PUBLISHED,
  scheduled: VideoStatus.SCHEDULED,
  draft: VideoStatus.DRAFT,
};

/** Who can see a video, from widest to narrowest. `visibility.<key>` is its name, `visibility.<key>Hint` what it means. */
export const VIDEO_VISIBILITIES: { value: common.Visibility; key: string }[] = [
  { value: Visibility.PUBLIC, key: "public" },
  { value: Visibility.NO_FEED, key: "noFeed" },
  { value: Visibility.UNLISTED, key: "unlisted" },
  { value: Visibility.FOLLOWERS, key: "followers" },
  { value: Visibility.FRIENDS, key: "friends" },
  { value: Visibility.CLOSE_FRIENDS, key: "closeFriends" },
  { value: Visibility.CIRCLE, key: "circle" },
  { value: Visibility.PRIVATE, key: "private" },
];

/** Everything the details tab of a video edits, as a form holds it. */
export interface DetailsDraft {
  title: string;
  description: string;
  tags: string[];
  category: video.VideoCategory;
  game: string;
  chapters: ChapterDraft[];
  visibility: common.Visibility;
  /** For CIRCLE: one of the caller's circles. */
  circleId: string;
  allowLink: boolean;
  ageRestricted: boolean;
  commentsEnabled: boolean;
  notifySubscribers: boolean;
}

export function draftFrom(item: video.Video): DetailsDraft {
  return {
    title: item.summary?.title ?? "",
    description: item.description,
    tags: [...item.tags],
    category: item.summary?.category ?? video.VideoCategory.UNSPECIFIED,
    game: item.game,
    chapters: toDrafts(item.chapters),
    visibility: item.summary?.visibility || Visibility.PRIVATE,
    circleId: item.studio?.circleId ?? "",
    allowLink: item.allowLink,
    ageRestricted: item.summary?.ageRestricted ?? false,
    commentsEnabled: item.commentsEnabled,
    notifySubscribers: item.studio?.notifySubscribers ?? true,
  };
}

/** The draft without what only the editor needs (row keys), to tell whether anything was changed. */
export function draftSignature(draft: DetailsDraft): string {
  return JSON.stringify({
    ...draft,
    chapters: draft.chapters.map((chapter) => [chapter.time, chapter.title]),
  });
}

/** Whether the draft can be saved: it has a title and its chapters are in order. */
export function draftProblem(
  draft: DetailsDraft,
  durationSeconds: number,
): "title" | "chapters" | null {
  if (!draft.title.trim()) return "title";
  return validateChapters(draft.chapters, durationSeconds).some(Boolean) ? "chapters" : null;
}

/** What `UpdateVideo` takes from a draft that has no problem (`draftProblem`). */
export function draftToUpdate(draft: DetailsDraft) {
  return {
    title: draft.title.trim(),
    description: draft.description,
    tags: { tags: draft.tags },
    category: draft.category,
    game: draft.game.trim(),
    visibility: draft.visibility,
    circleId: draft.visibility === Visibility.CIRCLE ? draft.circleId : "",
    ageRestricted: draft.ageRestricted,
    commentsEnabled: draft.commentsEnabled,
    notifySubscribers: draft.notifySubscribers,
    chapters: { chapters: toChapters(draft.chapters) },
    allowLink: draft.visibility === Visibility.FRIENDS && draft.allowLink,
  };
}
