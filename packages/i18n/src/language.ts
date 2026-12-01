import ar from "./locales/ar.json";
import arz from "./locales/arz.json";
import bn from "./locales/bn.json";
import de from "./locales/de.json";
import en from "./locales/en.json";
import es from "./locales/es.json";
import fr from "./locales/fr.json";
import hi from "./locales/hi.json";
import id from "./locales/id.json";
import ja from "./locales/ja.json";
import pcm from "./locales/pcm.json";
import pt_BR from "./locales/pt-BR.json";
import ru from "./locales/ru.json";
import ur from "./locales/ur.json";
import zh_Hans from "./locales/zh-Hans.json";

interface LocaleMetadata {
  label: string;
  rtl: boolean;
  active: boolean;
  intlFallback?: string;
}

const LOCALES = {
  ja: ja,
  en: en,
  "zh-Hans": zh_Hans,
  hi: hi,
  es: es,
  ar: ar,
  fr: fr,
  bn: bn,
  "pt-BR": pt_BR,
  id: id,
  ur: ur,
  ru: ru,
  de: de,
  pcm: pcm,
  arz: arz,
} satisfies Record<string, LocaleMetadata>;

export type Language = keyof typeof LOCALES;
export type Direction = "ltr" | "rtl";
export const LOCALE_METADATA: Readonly<Record<Language, LocaleMetadata>> = LOCALES;
export const ALL_LANGUAGES = Object.keys(LOCALES) as Language[];
export const SUPPORTED_LANGUAGES: readonly Language[] = ALL_LANGUAGES.filter(
  (language) => LOCALES[language].active,
);

/** BCP 47 core-language lookup with explicit choices for the catalogs we ship. */
export function matchLanguage(
  input: string | null | undefined,
  available: readonly Language[] = SUPPORTED_LANGUAGES,
): Language | undefined {
  if (!input) return undefined;
  let locale: Intl.Locale;
  try {
    locale = new Intl.Locale(input.trim().replaceAll("_", "-"));
  } catch {
    return undefined;
  }

  const { language, region, script } = locale;
  let choices: readonly string[] = [language];
  if (language === "zh") {
    // An explicit script wins over region. Traditional Chinese has its own catalog.
    const traditional = script === "Hant" || (!script && ["TW", "HK", "MO"].includes(region ?? ""));
    choices = traditional || (script && script !== "Hans") ? [] : ["zh-Hans"];
  } else if (language === "pt") {
    choices = ["pt-BR"];
  } else if (language === "arz" || (language === "ar" && region === "EG")) {
    choices = ["arz", "ar"];
  }
  return (
    available.find((candidate) => choices[0] === candidate) ??
    available.find((candidate) => choices[1] === candidate)
  );
}

/** A missing preference starts in Japanese; an unsupported preference falls back to English. */
export function normalizeLanguage(input: string | null | undefined): Language {
  return input ? (matchLanguage(input) ?? "en") : "ja";
}

export function preferredLanguage(languages: readonly (string | null | undefined)[]): Language {
  for (const input of languages) {
    const language = matchLanguage(input);
    if (language) return language;
  }
  return languages.some(Boolean) ? "en" : "ja";
}

export function languageDirection(language: Language): Direction {
  return LOCALE_METADATA[language].rtl ? "rtl" : "ltr";
}

/** Apply both values together at the browser and Studio document boundary. */
export function applyDocumentLanguage(
  root: { lang: string; dir: string },
  language: Language,
): void {
  root.lang = language;
  root.dir = languageDirection(language);
}

type IntlLocaleSupport = {
  supportedLocalesOf(locales: string | string[], options?: { localeMatcher: "lookup" }): string[];
};

/** Preserve the UI language, using a CLDR alias only for a formatter that lacks its data. */
export function formatterLocale(language: string, formatter: IntlLocaleSupport): string {
  const fallback = LOCALE_METADATA[language as Language]?.intlFallback;
  if (!fallback || formatter.supportedLocalesOf(language, { localeMatcher: "lookup" }).length) {
    return language;
  }
  return fallback;
}
