import { i18nextPluralLocales } from "@tokuly/i18n/i18next";
import { matchLanguage, preferredLanguage } from "@tokuly/i18n/language";
import { resources } from "@tokuly/i18n/native";
import { getLocales } from "expo-localization";
import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";
import { readSecureNow } from "#/platform/secure-storage";

/**
 * The app's i18next instance: the shared namespaces of `@tokuly/i18n`
 * (session, map, friends, profile, the mobile screens…), Japanese first, in
 * the language chosen in the account settings, else the device's.
 */
export const LANGUAGE_KEY = "tokuly.language";

const i18n = createInstance();
const language =
  matchLanguage(readSecureNow(LANGUAGE_KEY)) ??
  preferredLanguage(getLocales().map(({ languageTag }) => languageTag));
void i18n
  .use(i18nextPluralLocales)
  .use(initReactI18next)
  .init({
    resources,
    lng: language,
    fallbackLng: false,
    load: "currentOnly",
    defaultNS: "common",
    interpolation: { escapeValue: false },
    returnNull: false,
    initAsync: false,
  });

export default i18n;
