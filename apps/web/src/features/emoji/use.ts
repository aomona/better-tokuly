import type { QueryClient } from "@tanstack/react-query";
import { emojiKeys, type UnicodeTable, unicodeTable } from "@tokuly/core/emoji";
import { useEffect, useState } from "react";
import { type Language, normalizeLanguage } from "#/lib/i18n";
import { loadModule, loadNow } from "#/lib/load-module";
import { useTranslation } from "#/lib/use-translation";
import { emojiClient } from "./api";

// ───────────────────────────── Reporting use ─────────────────────────────

/** `RecordUse` takes at most this many emoji per call. */
const BATCH = 50;
const FLUSH_MS = 1500;

const waiting = new Set<string>();
let timer: ReturnType<typeof setTimeout> | undefined;
let cache: QueryClient | undefined;

/** Called once by the feature's background component, so that reporting can refresh "recently used". */
export function bindUseReporting(queryClient: QueryClient): void {
  cache = queryClient;
}

async function flush(): Promise<void> {
  timer = undefined;
  const batch = [...waiting].slice(0, BATCH);
  for (const item of batch) waiting.delete(item);
  if (waiting.size > 0) timer = setTimeout(flush, FLUSH_MS);
  if (batch.length === 0) return;
  try {
    await emojiClient().recordUse({ emojis: batch });
    void cache?.invalidateQueries({ queryKey: emojiKeys.recent });
  } catch {
    // "Recently used" is a convenience: a report that did not arrive is not worth an error.
  }
}

/**
 * Tells the server which emoji the person just used, so they appear under
 * "recently used" and count towards "popular". Each is written as in text:
 * `:name:` or the Unicode emoji itself. Uses are collected for a moment and
 * sent together. The picker reports what is picked from it; a composer
 * reports what was typed by hand (`shortcodesIn(text)`), after sending.
 */
export function recordEmojiUse(emojis: Iterable<string>): void {
  if (typeof window === "undefined") return;
  for (const item of emojis) if (item) waiting.add(item);
  if (waiting.size > 0 && !timer) timer = setTimeout(flush, FLUSH_MS);
}

// ───────────────────────────── The Unicode table, on demand ─────────────────────────────

/** Every Unicode emoji in the shown language (emojibase-data, CLDR), loaded when a picker or the autocomplete first wants it. */
function loadData(language: Language) {
  const github = loadNow(() => import("emojibase-data/en/shortcodes/github.json"));
  return Promise.all(
    language === "ja"
      ? [
          loadNow(() => import("emojibase-data/ja/data.json")),
          loadNow(() => import("emojibase-data/ja/messages.json")),
          github,
        ]
      : [
          loadNow(() => import("emojibase-data/en/data.json")),
          loadNow(() => import("emojibase-data/en/messages.json")),
          github,
        ],
  ).then(([emojis, messages, shortcodes]) =>
    unicodeTable(emojis.default, messages.default, shortcodes.default),
  );
}

const tables = new Map<Language, UnicodeTable>();
const loading = new Map<Language, Promise<UnicodeTable>>();

/** Loads the language's table once; a load that failed is forgotten, so the next call loads again. */
export function loadUnicodeTable(language: Language): Promise<UnicodeTable> {
  let pending = loading.get(language);
  if (!pending) {
    pending = loadData(language).then(
      (table) => {
        tables.set(language, table);
        return table;
      },
      (error: unknown) => {
        loading.delete(language);
        throw error;
      },
    );
    loading.set(language, pending);
  }
  return pending;
}

/**
 * The Unicode emoji with their search words, in the shown language;
 * `undefined` for the instant it takes to load them, or until the device is
 * back online when they did not arrive (`loadModule`).
 */
export function useUnicodeTable(enabled = true): UnicodeTable | undefined {
  const { i18n } = useTranslation();
  const language = normalizeLanguage(i18n.language);
  // Held in state, not read from `tables` on render: a render must see the table arrive.
  const [loaded, setLoaded] = useState(() => tables.get(language));
  useEffect(() => {
    if (!enabled) return;
    return loadModule(() => loadUnicodeTable(language), setLoaded);
  }, [enabled, language]);
  return enabled ? loaded : undefined;
}
