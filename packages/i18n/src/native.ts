import ar from "./ar";
import arz from "./arz";
import bn from "./bn";
import de from "./de";
import en from "./en";
import es from "./es";
import fr from "./fr";
import hi from "./hi";
import id from "./id";
import ja from "./ja";
import { type Language, SUPPORTED_LANGUAGES } from "./language";
import pcm from "./pcm";
import pt_BR from "./pt-BR";
import ru from "./ru";
import ur from "./ur";
import zh_Hans from "./zh-Hans";

// Metro requires a static import for each language's namespace index.
const catalogs = {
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
} satisfies Record<Language, Record<string, Record<string, unknown>>>;

export const resources: Record<
  string,
  Record<string, Record<string, unknown>>
> = Object.fromEntries(SUPPORTED_LANGUAGES.map((language) => [language, catalogs[language]]));
