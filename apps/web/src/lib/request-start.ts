import { createServerFn } from "@tanstack/react-start";
import { getCookie, getRequestHeader, setCookie } from "@tanstack/react-start/server";
import { matchLanguage } from "@tokuly/i18n/language";
import { acceptedLanguage } from "#/lib/accept-language";
import { createI18n, LANGUAGE_COOKIE, type Language, loadAllStrings } from "#/lib/i18n";

/**
 * Set (readable, nothing secret in it) by the app's hand-off
 * (`/api/auth/handoff`) beside the refresh cookie: a fresh in-app web view
 * has no hint of its own, yet a session is waiting for it.
 */
const HANDOFF_HINT_COOKIE = "tokuly_session_hint";

/** What the server render decides once per page load and hands to the client. */
export interface RequestStart {
  /** The language to render in: the user's saved choice, else what the browser asks for. */
  language: Language;
  title: string;
  description: string;
  /** The hand-off left its hint: the client restores the session without parsing a cookie. */
  handedOff: boolean;
}

export const getRequestStart = createServerFn({ method: "GET" }).handler(
  async (): Promise<RequestStart> => {
    const saved = getCookie(LANGUAGE_COOKIE);
    const language = matchLanguage(saved) ?? acceptedLanguage(getRequestHeader("accept-language"));
    const handedOff = getCookie(HANDOFF_HINT_COOKIE) !== undefined;
    // Taken once: the page that read it is the one that restores the session.
    if (handedOff) setCookie(HANDOFF_HINT_COOKIE, "", { path: "/", maxAge: 0, sameSite: "lax" });
    await Promise.all([loadAllStrings(language), loadAllStrings("ja")]);
    const t = createI18n(language).getFixedT(language, "common");
    return {
      language,
      handedOff,
      title: t("document.title"),
      description: t("document.description"),
    };
  },
);
