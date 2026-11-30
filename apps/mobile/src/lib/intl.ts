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
import "@formatjs/intl-relativetimeformat/polyfill.js";
import "@formatjs/intl-relativetimeformat/locale-data/en.js";
import "@formatjs/intl-relativetimeformat/locale-data/ja.js";
import "@formatjs/intl-segmenter/polyfill.js";
