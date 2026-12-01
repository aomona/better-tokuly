import { community, create, fromDate } from "@tokuly/api";

/** How long a poll stays open, in hours; 0: until its author ends it. Names are under `community:poll.deadlines`. */
export const POLL_DEADLINES = [
  { hours: 0, key: "none" },
  { hours: 1, key: "hour" },
  { hours: 24, key: "day" },
  { hours: 72, key: "days3" },
  { hours: 168, key: "week" },
] as const;

/** The most options a thread's poll takes, and the longest one (the server's limits). */
export const POLL_MAX_OPTIONS = 6;
export const POLL_OPTION_MAX_CHARS = 80;

/** A poll being written under a new thread. */
export interface ThreadPollDraft {
  options: string[];
  multiple: boolean;
  hours: number;
}

export const emptyThreadPoll = (): ThreadPollDraft => ({
  options: ["", ""],
  multiple: false,
  hours: 0,
});

/** The options that count: trimmed, the empty ones left out. */
const filled = (draft: ThreadPollDraft) =>
  draft.options.map((option) => option.trim()).filter(Boolean);

/** Whether the poll can be sent: two options or more, all different. */
export function pollReady(draft: ThreadPollDraft): boolean {
  const options = filled(draft);
  return options.length >= 2 && new Set(options).size === options.length;
}

/** The poll of a `CreateThread` request, its deadline counted from `now`. */
export function pollInput(draft: ThreadPollDraft, now = Date.now()): community.PollInput {
  return create(community.PollInputSchema, {
    options: filled(draft),
    multipleChoice: draft.multiple,
    closesAt: draft.hours > 0 ? fromDate(new Date(now + draft.hours * 3_600_000)) : undefined,
  });
}
