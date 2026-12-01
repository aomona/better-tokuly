import { i18nextPluralLocales } from "@tokuly/i18n/i18next";
import {
  applyDocumentLanguage,
  normalizeLanguage,
  preferredLanguage,
  SUPPORTED_LANGUAGES,
} from "@tokuly/i18n/language";
import { createInstance, type Resource } from "i18next";
import { initReactI18next } from "react-i18next";

const shared = import.meta.glob<{ default: Record<string, unknown> }>(
  "../../../../packages/i18n/src/*/{auth,common,errors,live}.ts",
  { eager: true },
);
const studioStrings = import.meta.glob<{ default: Record<string, unknown> }>(
  "../i18n/*/studio.ts",
  { eager: true },
);

const sharedNamespaces = ["live", "auth", "common", "errors"];
const resources: Resource = {};
for (const language of SUPPORTED_LANGUAGES) {
  const studio = studioStrings[`../i18n/${language}/studio.ts`]?.default;
  if (!studio) throw new Error(`No Studio strings for ${language}`);
  resources[language] = { studio };
  for (const namespace of sharedNamespaces) {
    const module = shared[`../../../../packages/i18n/src/${language}/${namespace}.ts`];
    if (!module) throw new Error(`No ${namespace} strings for ${language}`);
    resources[language][namespace] = module.default;
  }
}

/** Studio bundles its catalog and follows the system language preference. */
const i18n = createInstance();
const language = preferredLanguage(
  typeof navigator === "undefined" ? [] : (navigator.languages ?? [navigator.language]),
);
i18n.on("languageChanged", (next) => {
  if (typeof document !== "undefined") {
    applyDocumentLanguage(document.documentElement, normalizeLanguage(next));
  }
});
void i18n
  .use(i18nextPluralLocales)
  .use(initReactI18next)
  .init({
    lng: language,
    fallbackLng: false,
    load: "currentOnly",
    defaultNS: "studio",
    ns: ["studio", ...sharedNamespaces],
    resources,
    interpolation: { escapeValue: false },
    initAsync: false,
  });

export default i18n;
