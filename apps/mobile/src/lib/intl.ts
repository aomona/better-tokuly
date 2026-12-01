// The parts of the ECMAScript Internationalization API that Hermes lacks, from formatjs, for the
// languages the app speaks. Each `polyfill` entry installs itself only where the runtime has no
// implementation of its own; the locale data then fills in the polyfill. `Intl.RelativeTimeFormat`
// ("3分前") needs `Intl.PluralRules`, which needs `Intl.Locale` and `getCanonicalLocales`.
// `Intl.Segmenter` counts graphemes: valibot's `minGraphemes`/`maxGraphemes` (the form rules of
// `@tokuly/core`) construct one unguarded, and without it every such form threw (#1048).
import "@formatjs/intl-getcanonicallocales/polyfill.js";
import "@formatjs/intl-locale/polyfill.js";
import "@formatjs/intl-pluralrules/polyfill.js";
import "@formatjs/intl-pluralrules/locale-data/en.js";
import "@formatjs/intl-pluralrules/locale-data/ja.js";
import "@formatjs/intl-pluralrules/locale-data/ar.js";
import "@formatjs/intl-pluralrules/locale-data/bn.js";
import "@formatjs/intl-pluralrules/locale-data/de.js";
import "@formatjs/intl-pluralrules/locale-data/es.js";
import "@formatjs/intl-pluralrules/locale-data/fr.js";
import "@formatjs/intl-pluralrules/locale-data/hi.js";
import "@formatjs/intl-pluralrules/locale-data/id.js";
import "@formatjs/intl-pluralrules/locale-data/pcm.js";
import "@formatjs/intl-pluralrules/locale-data/pt.js";
import "@formatjs/intl-pluralrules/locale-data/ru.js";
import "@formatjs/intl-pluralrules/locale-data/ur.js";
import "@formatjs/intl-pluralrules/locale-data/zh.js";
import "@formatjs/intl-relativetimeformat/polyfill.js";
import "@formatjs/intl-relativetimeformat/locale-data/en.js";
import "@formatjs/intl-relativetimeformat/locale-data/ja.js";
import "@formatjs/intl-relativetimeformat/locale-data/ar.js";
import "@formatjs/intl-relativetimeformat/locale-data/ar-EG.js";
import "@formatjs/intl-relativetimeformat/locale-data/bn.js";
import "@formatjs/intl-relativetimeformat/locale-data/de.js";
import "@formatjs/intl-relativetimeformat/locale-data/en-NG.js";
import "@formatjs/intl-relativetimeformat/locale-data/es.js";
import "@formatjs/intl-relativetimeformat/locale-data/fr.js";
import "@formatjs/intl-relativetimeformat/locale-data/hi.js";
import "@formatjs/intl-relativetimeformat/locale-data/id.js";
import "@formatjs/intl-relativetimeformat/locale-data/pcm.js";
import "@formatjs/intl-relativetimeformat/locale-data/pt.js";
import "@formatjs/intl-relativetimeformat/locale-data/ru.js";
import "@formatjs/intl-relativetimeformat/locale-data/ur.js";
import "@formatjs/intl-relativetimeformat/locale-data/zh-Hans.js";
import "@formatjs/intl-segmenter/polyfill.js";
