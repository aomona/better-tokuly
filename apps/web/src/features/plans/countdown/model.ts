import type { common } from "@tokuly/api";

/** The server's text in the language on show. */
export function localized(text: common.LocalizedText | undefined, language: string): string {
  if (!text) return "";
  return (language.startsWith("ja") ? text.ja : text.en) || text.ja || text.en;
}
