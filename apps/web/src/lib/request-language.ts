import { createServerFn } from "@tanstack/react-start";
import { getCookie, getRequestHeader } from "@tanstack/react-start/server";
import { acceptedLanguage } from "#/lib/accept-language";
import { LANGUAGE_COOKIE, type Language } from "#/lib/i18n";

/**
 * The language to render a request in: the user's saved choice, else what
 * the browser asks for (`acceptedLanguage`).
 */
export const getRequestLanguage = createServerFn({ method: "GET" }).handler(
  async (): Promise<Language> => {
    const saved = getCookie(LANGUAGE_COOKIE);
    if (saved === "ja" || saved === "en") return saved;
    return acceptedLanguage(getRequestHeader("accept-language"));
  },
);
