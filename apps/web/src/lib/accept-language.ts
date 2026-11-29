import { match } from "@formatjs/intl-localematcher";
import { type Language, normalizeLanguage, SUPPORTED_LANGUAGES } from "@tokuly/i18n/language";
import Negotiator from "negotiator";

/**
 * The language a browser asks for (`Accept-Language`, RFC 9110): its entries
 * in the order of their q-values (negotiator), matched to the app's
 * languages (RFC 4647, @formatjs/intl-localematcher). A header that names
 * none of them gets English; no header at all gets Japanese, Tokuly's home.
 */
export function acceptedLanguage(header: string | undefined): Language {
  if (!header?.trim()) return normalizeLanguage(undefined);
  const requested = new Negotiator({ headers: { "accept-language": header } }).languages();
  try {
    return match(requested, [...SUPPORTED_LANGUAGES], "en") as Language;
  } catch {
    // A tag that is not one (`*`, a typo): nothing the app speaks was asked for by name.
    return "en";
  }
}
