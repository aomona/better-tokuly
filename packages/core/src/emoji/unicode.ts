import type { Emoji, MessagesDataset, ShortcodesDataset } from "emojibase";

/**
 * The Unicode emoji the pickers offer, built from emojibase-data: the
 * emoji of the shown language's dataset (CLDR names and words) up to
 * `MAX_EMOJI_VERSION`, grouped as CLDR groups them, with GitHub's shortcodes
 * as more words (`thumbsup`). Each app loads the datasets on demand and
 * hands them here; nothing in this module holds data.
 */

/** A Unicode emoji, its name in the shown language and the words it is found by. */
export interface UnicodeEmoji {
  emoji: string;
  name: string;
  words: string[];
}

export interface UnicodeGroup {
  /** CLDR's key for the group (`smileys-emotion`, `animals-nature`…). */
  key: string;
  /** Its name in the shown language. */
  name: string;
  /** The emoji shown on the group's tab: its first. */
  icon: string;
  emoji: UnicodeEmoji[];
}

export interface UnicodeTable {
  groups: UnicodeGroup[];
  all: UnicodeEmoji[];
}

/** Skin-tone swatches and the like: parts of emoji, not emoji to pick. */
const COMPONENT_GROUP = 2;

/**
 * The newest Emoji version offered. Newer emoji are left out until the
 * fonts of most devices draw them (Emoji 16 was still a blank box on many
 * Android and Windows fonts in late 2026); offering them shows an empty box.
 */
export const MAX_EMOJI_VERSION = 15.1;

export function unicodeTable(
  emojis: readonly Emoji[],
  messages: MessagesDataset,
  shortcodes: ShortcodesDataset = {},
): UnicodeTable {
  const byGroup = new Map<number, UnicodeEmoji[]>();
  const sorted = [...emojis].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  for (const entry of sorted) {
    if (entry.group === undefined || entry.group === COMPONENT_GROUP) continue;
    if (entry.version > MAX_EMOJI_VERSION) continue;
    const codes = shortcodes[entry.hexcode];
    const item: UnicodeEmoji = {
      emoji: entry.emoji,
      name: entry.label,
      words: [
        entry.label,
        ...(entry.tags ?? []),
        ...(Array.isArray(codes) ? codes : codes ? [codes] : []),
      ],
    };
    const group = byGroup.get(entry.group);
    if (group) group.push(item);
    else byGroup.set(entry.group, [item]);
  }
  const groups = messages.groups.flatMap((group): UnicodeGroup[] => {
    const emoji = byGroup.get(group.order);
    return emoji?.[0] ? [{ key: group.key, name: group.message, icon: emoji[0].emoji, emoji }] : [];
  });
  return { groups, all: groups.flatMap((group) => group.emoji) };
}
