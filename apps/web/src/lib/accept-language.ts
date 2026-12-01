import { type Language, preferredLanguage } from "@tokuly/i18n/language";
import Negotiator from "negotiator";

/** RFC 9110 quality ordering comes from Negotiator; invalid ranges are ignored individually. */
export function acceptedLanguage(header: string | undefined): Language {
  if (!header?.trim()) return "ja";
  const requested = new Negotiator({ headers: { "accept-language": header } }).languages();
  return requested.length ? preferredLanguage(requested) : "en";
}
