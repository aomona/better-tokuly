import type { Language } from "@tokuly/i18n";
import { writeSecure } from "#/platform/secure-storage";
import i18n, { LANGUAGE_KEY } from "./i18n";

/** Switches the app's language at once and keeps the choice for the next start of the app. */
export async function setAppLanguage(language: Language): Promise<void> {
  await i18n.changeLanguage(language);
  await writeSecure(LANGUAGE_KEY, language);
}
