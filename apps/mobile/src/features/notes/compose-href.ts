/** What the composer is opened for: a new note, a reply, a quote, a draft to go on with, text to start from, or a channel to post into. */
export interface ComposeParams {
  replyTo?: string;
  quote?: string;
  draft?: string;
  /** Text to start from (a hashtag page offers its `#tag`). */
  text?: string;
  /** The channel the note is posted into (its page offers that). */
  channel?: string;
}

/** The composer's route (a modal) for `params`. */
export function composeHref(params: ComposeParams = {}): `/notes/compose${string}` {
  const query = Object.entries(params)
    .filter(([, value]) => value)
    .map(([key, value]) => `${key}=${encodeURIComponent(value as string)}`)
    .join("&");
  return `/notes/compose${query ? `?${query}` : ""}`;
}
