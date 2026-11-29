import * as v from "valibot";

/**
 * The rules of the text on a profile, as forms check them before saving:
 * the server's (identity `users.rs`), with its reasons as the messages, so a
 * form shows the same `errors` text for a value it refuses itself as for one
 * the server refuses. Lengths count graphemes after trimming, as the server
 * does. Move to the proto (`buf.validate`) with identity's rules (#738).
 */

export const DISPLAY_NAME_MAX = 40;
export const BIO_MAX = 300;
export const SCHOOL_NAME_MAX = 60;

/** No control characters (a line break, a tab…): the server refuses them in one-line texts. */
const NO_CONTROLS = /^\P{Cc}*$/u;

export const displayNameRule = v.pipe(
  v.string(),
  v.trim(),
  v.minGraphemes(1, "DISPLAY_NAME_INVALID"),
  v.maxGraphemes(DISPLAY_NAME_MAX, "DISPLAY_NAME_INVALID"),
  v.regex(NO_CONTROLS, "DISPLAY_NAME_INVALID"),
);

/** 3–24 of a-z, 0-9, `_` and `-`, starting with a letter or a digit (lower case: forms lower it as it is typed). */
export const handleRule = v.pipe(
  v.string(),
  v.regex(/^[a-z0-9][a-z0-9_-]{2,23}$/, "HANDLE_INVALID"),
);

/** What a handle field keeps of what is typed: lower case, only the characters a handle has. */
export function handleInput(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9_-]/g, "");
}

/**
 * The reason for a handle `CheckHandle` answered as not available (its
 * `reason`: `TAKEN`, `RESERVED`, `INVALID_FORMAT`), as the reasons a save
 * would be refused with.
 */
export function handleRefusal(reason: string): string {
  return reason === "TAKEN"
    ? "HANDLE_TAKEN"
    : reason === "RESERVED"
      ? "HANDLE_RESERVED"
      : "HANDLE_INVALID";
}

export const bioRule = v.pipe(v.string(), v.trim(), v.maxGraphemes(BIO_MAX, "BIO_TOO_LONG"));

export const schoolNameRule = v.pipe(
  v.string(),
  v.trim(),
  v.maxGraphemes(SCHOOL_NAME_MAX, "SCHOOL_NAME_INVALID"),
  v.regex(NO_CONTROLS, "SCHOOL_NAME_INVALID"),
);
