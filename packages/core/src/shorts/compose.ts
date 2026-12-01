import { common, type shorts } from "@tokuly/api";

/** Who sees a short and what others may do with it. */
export interface ShortSettings {
  visibility: common.Visibility;
  /** For CIRCLE: one of the caller's circles. */
  circleId: string;
  commentsEnabled: boolean;
  allowRemix: boolean;
  allowDuet: boolean;
}

export const DEFAULT_SETTINGS: ShortSettings = {
  // The server's own default: friends first, the world on purpose.
  visibility: common.Visibility.FRIENDS,
  circleId: "",
  commentsEnabled: true,
  allowRemix: true,
  allowDuet: true,
};

/** Every audience a short may have, with its name in the `shorts` strings (`visibility.<key>.label`). */
export const VISIBILITIES = [
  [common.Visibility.PUBLIC, "public"],
  [common.Visibility.FOLLOWERS, "followers"],
  [common.Visibility.FRIENDS, "friends"],
  [common.Visibility.CLOSE_FRIENDS, "closeFriends"],
  [common.Visibility.CIRCLE, "circle"],
  [common.Visibility.NO_FEED, "noFeed"],
  [common.Visibility.UNLISTED, "unlisted"],
  [common.Visibility.PRIVATE, "private"],
] as const;

/** What a request sends as `circle_id` for these settings. */
export function circleOf(settings: ShortSettings): string {
  return settings.visibility === common.Visibility.CIRCLE ? settings.circleId : "";
}

/**
 * The name of a visibility in the `shorts` strings. An audience this client
 * does not know reads as the narrowest one, never as something wider.
 */
export function visibilityKey(visibility: common.Visibility): string {
  return VISIBILITIES.find(([value]) => value === visibility)?.[1] ?? "private";
}

/** What a new short's sound is set to. */
export type SoundChoice =
  /** The video's own audio, which becomes an original sound; `title` names it (optional). */
  | { kind: "own"; title: string }
  /** A sound that already exists: another short's, or a named track. */
  | { kind: "existing"; sound: shorts.Sound }
  /** A track from outside Tokuly, by name. */
  | { kind: "external"; title: string; artist: string };

/** The choice as the API takes it. `undefined` leaves it to the server (an original sound of its own). */
export function soundInput(
  choice: SoundChoice,
):
  | { sound: { case: "soundId" | "originalTitle"; value: string } }
  | { sound: { case: "external"; value: { title: string; artist: string } } }
  | undefined {
  if (choice.kind === "existing") return { sound: { case: "soundId", value: choice.sound.id } };
  if (choice.kind === "external") {
    const title = choice.title.trim();
    return title
      ? { sound: { case: "external", value: { title, artist: choice.artist.trim() } } }
      : undefined;
  }
  const title = choice.title.trim();
  return title ? { sound: { case: "originalTitle", value: title } } : undefined;
}

/** What a link to the post form asks it to start from. */
export interface CreateSearch {
  /** Start with this sound ("use this sound"). */
  sound?: string;
  /** Make a remix or a duet of this short. */
  remix?: string;
  kind?: "remix" | "duet";
  /** Start from this clip instead of a file. */
  clip?: string;
  /** Start the caption with this hashtag. */
  tag?: string;
}

export function validateCreateSearch(search: Record<string, unknown>): CreateSearch {
  const text = (value: unknown) => (typeof value === "string" && value ? value : undefined);
  const remix = text(search.remix);
  return {
    ...(text(search.sound) ? { sound: text(search.sound) } : {}),
    ...(remix
      ? { remix, kind: search.kind === "duet" ? ("duet" as const) : ("remix" as const) }
      : {}),
    ...(text(search.clip) ? { clip: text(search.clip) } : {}),
    ...(text(search.tag) ? { tag: text(search.tag) } : {}),
  };
}
