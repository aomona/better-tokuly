import { common, video } from "@tokuly/api";
import { findLinks } from "../links";
import { parseClock, parseTimeParam } from "./format";

const { PlaybackBlock, ProcessingState, Rating, PlaylistKind } = video;

/** Where playback begins: the link's `?t=`, else where the viewer left off (unless that is the very end). */
export function startPosition(
  param: string | undefined,
  summary: Pick<video.VideoSummary, "durationSeconds" | "resumePositionSeconds" | "watched">,
): number {
  const asked = parseTimeParam(param);
  if (asked !== null) return Math.min(asked, Math.max(0, summary.durationSeconds - 1));
  const resume = summary.resumePositionSeconds;
  return summary.watched || resume < 3 || resume > summary.durationSeconds - 5 ? 0 : resume;
}

/** The chapter playing at `time` (chapters are sorted by start). */
export function chapterAt(chapters: video.Chapter[], time: number): video.Chapter | undefined {
  let current: video.Chapter | undefined;
  for (const chapter of chapters) {
    if (chapter.startSeconds <= time + 0.001) current = chapter;
    else break;
  }
  return current;
}

/** A piece of a creator's free text: plain, a web address, or a clock time to jump to. */
export type DescriptionPart =
  | { kind: "text"; text: string }
  | { kind: "link"; text: string }
  | { kind: "time"; text: string; seconds: number };

const CLOCK = /\b(\d{1,2}:\d{2}(?::\d{2})?)\b/g;

/** A description (or a comment) cut into text, web addresses (`findLinks`) and clock times (`1:23`). */
export function descriptionParts(text: string): DescriptionPart[] {
  const parts: DescriptionPart[] = [];
  let last = 0;
  const pushText = (to: number) => {
    if (to > last) parts.push({ kind: "text", text: text.slice(last, to) });
  };
  /** The clock times in `text.slice(from, to)`, a run without links. */
  const pushRun = (from: number, to: number) => {
    for (const match of text.slice(from, to).matchAll(CLOCK)) {
      const seconds = parseClock(match[0]);
      if (seconds === null) continue;
      pushText(from + match.index);
      parts.push({ kind: "time", text: match[0], seconds });
      last = from + match.index + match[0].length;
    }
  };
  let position = 0;
  for (const link of findLinks(text)) {
    pushRun(position, link.start);
    pushText(link.start);
    parts.push({ kind: "link", text: link.url });
    last = position = link.end;
  }
  pushRun(position, text.length);
  pushText(text.length);
  return parts;
}

/**
 * `watch.audience.<key>` of the line under a title saying who can see the
 * video; `undefined` when it is plainly public. An audience this client does
 * not know reads as private.
 */
export function audienceKey(visibility: common.Visibility, allowLink: boolean): string | undefined {
  if (visibility === common.Visibility.PUBLIC) return undefined;
  const key = {
    [common.Visibility.NO_FEED]: "noFeed",
    [common.Visibility.UNLISTED]: "unlisted",
    [common.Visibility.FRIENDS]: allowLink ? "friendsOrLink" : "friends",
    [common.Visibility.PRIVATE]: "private",
    [common.Visibility.FOLLOWERS]: "followers",
    [common.Visibility.CLOSE_FRIENDS]: "closeFriends",
    [common.Visibility.CIRCLE]: "circle",
  }[visibility as number];
  return `watch.audience.${key ?? "private"}`;
}

/** Why the player is not there, as the `watch.blocked.<kind>Title` / `…Body` strings name it. */
export type BlockKind = "age" | "signIn" | "failed" | "processing";

export function blockKind(item: Pick<video.Video, "playbackBlock" | "summary">): BlockKind {
  if (item.playbackBlock === PlaybackBlock.AGE_RESTRICTED) return "age";
  if (item.playbackBlock === PlaybackBlock.SIGN_IN_REQUIRED) return "signIn";
  return item.summary?.processing === ProcessingState.FAILED ? "failed" : "processing";
}

/** The video with the viewer's rating changed, as the thumb shows it before the server answers. */
export function withRating(item: video.Video, next: video.Rating): video.Video {
  const before = item.viewer?.rating ?? Rating.NONE;
  return {
    ...item,
    viewer: item.viewer && { ...item.viewer, rating: next },
    summary: item.summary && {
      ...item.summary,
      likeCount:
        item.summary.likeCount +
        (next === Rating.LIKE ? 1n : 0n) -
        (before === Rating.LIKE ? 1n : 0n),
    },
  };
}

/** A playlist's name: the built-in ones are named by the app (`t` is the video namespace's). */
export function playlistTitle(
  playlist: Pick<video.Playlist, "kind" | "title">,
  t: (key: string) => string,
): string {
  if (playlist.kind === PlaylistKind.WATCH_LATER) return t("playlist.watchLater");
  if (playlist.kind === PlaylistKind.LIKED) return t("playlist.liked");
  return playlist.title;
}

/** The video after `currentId` in a playlist; `undefined` at its end or while it is not in the loaded part. */
export function nextInQueue(
  items: video.VideoSummary[],
  currentId: string | undefined,
): video.VideoSummary | undefined {
  const index = items.findIndex((item) => item.id === currentId);
  return index >= 0 ? items[index + 1] : undefined;
}

/** The best-fitting URL of an image for a box `pixels` wide (twice that, for sharp screens). */
export function imageUrl(image: common.Image | undefined, pixels: number): string | undefined {
  if (!image) return undefined;
  const fitting = image.variants
    .filter((variant) => variant.size >= pixels * 2)
    .sort((a, b) => a.size - b.size)[0];
  return fitting?.url ?? image.url ?? undefined;
}
