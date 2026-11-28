import enAuth from "@tokuly/i18n/en/auth";
import enCommon from "@tokuly/i18n/en/common";
import enErrors from "@tokuly/i18n/en/errors";
import enLive from "@tokuly/i18n/en/live";
import jaAuth from "@tokuly/i18n/ja/auth";
import jaCommon from "@tokuly/i18n/ja/common";
import jaErrors from "@tokuly/i18n/ja/errors";
import jaLive from "@tokuly/i18n/ja/live";
import { normalizeLanguage } from "@tokuly/i18n/language";
import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";
import enStudio from "#/i18n/en/studio";
import jaStudio from "#/i18n/ja/studio";

/**
 * The studio's strings: its own screens (`studio`) and the shared namespaces
 * it shows (`live` for everything streaming, `auth`, `common`, `errors`).
 * All of them are bundled: a desktop app has nothing to gain from loading
 * them later. The language is the system's, Japanese first.
 */
const i18n = createInstance();

void i18n.use(initReactI18next).init({
  lng: normalizeLanguage(typeof navigator === "undefined" ? "ja" : navigator.language),
  fallbackLng: "ja",
  defaultNS: "studio",
  ns: ["studio", "live", "auth", "common", "errors"],
  resources: {
    ja: { studio: jaStudio, live: jaLive, auth: jaAuth, common: jaCommon, errors: jaErrors },
    en: { studio: enStudio, live: enLive, auth: enAuth, common: enCommon, errors: enErrors },
  },
  interpolation: { escapeValue: false },
  initAsync: false,
});

export default i18n;
