import { i18nextPluralLocales } from "@tokuly/i18n/i18next";
import {
  applyDocumentLanguage,
  type Language,
  normalizeLanguage,
  SUPPORTED_LANGUAGES,
} from "@tokuly/i18n/language";
import {
  loadNamespace as loadShared,
  type Namespace,
  NAMESPACES as SHARED,
} from "@tokuly/i18n/load";
import {
  type BackendModule,
  createInstance,
  type i18n as I18n,
  type ResourceLanguage,
} from "i18next";
import { initReactI18next } from "react-i18next";

import { loadNow } from "./load-module";

export { type Language, normalizeLanguage, SUPPORTED_LANGUAGES } from "@tokuly/i18n/language";

/** Cookie remembering the chosen language, so the server renders in it too. */
export const LANGUAGE_COOKIE = "tokuly_lang";

/**
 * The strings, one chunk per namespace and language: the shared namespaces
 * (`@tokuly/i18n`) and one per file in `src/i18n/<language>/` for the
 * screens only the web app has, named after the file. The browser loads the
 * language it shows, and of it only what the page in front of it uses.
 */
const OWN = import.meta.glob<{ default: Record<string, unknown> }>("../i18n/*/*.ts");

function ownFile(language: string, namespace: string): string {
  return `../i18n/${language}/${namespace}.ts`;
}

async function loadNamespace(language: Language, namespace: string) {
  const own = OWN[ownFile(language, namespace)];
  if (own) return (await own()).default;
  if ((SHARED as readonly string[]).includes(namespace)) {
    return loadShared(language, namespace as Namespace);
  }
  throw new Error(`no strings named "${namespace}"`);
}

/** What every page shows: the app's own words and the error texts. */
const ALWAYS = ["common", "errors"];

/** Namespaces whose strings did not arrive, by language: loaded again once the device is back online. */
const notArrived = new Set<string>();

/**
 * A chunk that does not arrive (the connection dropped right then) is tried
 * again a few times (`done(error, true)`). After the last try i18next leaves
 * the namespace unloaded rather than failed, so the next lookup into it loads
 * it again (`parseMissingKeyHandler`), and so does the device coming back
 * online.
 */
const backend: BackendModule = {
  type: "backend",
  init() {},
  read(language, namespace, done) {
    const name = `${language}|${namespace}`;
    loadNamespace(normalizeLanguage(language), namespace).then(
      (strings) => {
        notArrived.delete(name);
        done(null, strings);
      },
      (error: Error) => {
        notArrived.add(name);
        done(error, true);
      },
    );
  },
};

const serverStrings = new Map<Language, ResourceLanguage>();
const pendingStrings = new Map<Language, Promise<void>>();

const ownNamespacePrefix = "../i18n/en/";
const namespaces = [
  ...SHARED,
  ...Object.keys(OWN)
    .filter((path) => path.startsWith(ownNamespacePrefix))
    .map((path) => path.slice(ownNamespacePrefix.length, -".ts".length)),
];

/** Unchanging resource bundles can be shared across SSR requests. Instances cannot. */
export function loadAllStrings(language: Language = "ja"): Promise<void> {
  if (serverStrings.has(language)) return Promise.resolve();
  const pending =
    pendingStrings.get(language) ??
    (async () => {
      const entries = await Promise.all(
        namespaces.map(async (name) => [name, await loadNamespace(language, name)] as const),
      );
      serverStrings.set(language, Object.fromEntries(entries));
      // Some code outside React uses the server's historical Japanese default instance.
      if (language === "ja") {
        for (const [name, strings] of entries) i18n.addResourceBundle(language, name, strings);
      }
    })().finally(() => pendingStrings.delete(language));
  pendingStrings.set(language, pending);
  return pending;
}

const OPTIONS = {
  fallbackLng: false,
  load: "currentOnly",
  defaultNS: "common",
  interpolation: { escapeValue: false },
  returnNull: false,
} as const;

/** The server's instance for one request (after `loadAllStrings()`). */
export function createI18n(language: Language): I18n {
  const resources = serverStrings.get(language);
  if (!resources) throw new Error("loadAllStrings() has not finished");
  return createServerI18n(language, resources);
}

function createServerI18n(language: Language, resources: ResourceLanguage): I18n {
  const instance = createInstance();
  void instance.use(i18nextPluralLocales).init({
    ...OPTIONS,
    resources: { [language]: resources },
    lng: language,
    initAsync: false,
  });
  return instance;
}

/**
 * The browser's instance. It starts in the language the server rendered
 * (`<html lang>`), so hydration always matches. A component's namespaces
 * load when `useTranslation(namespace)` first asks; a component that is
 * hydrating suspends for them, so it says what the server said
 * (`#/lib/use-translation`). A lookup into a namespace nobody has
 * loaded yet (`t("chat:…")` from another feature, `i18n.t` outside a
 * component) shows nothing, starts loading it, and every `useTranslation`
 * renders again once it is there, with a new `t`: the React Compiler keeps
 * what a component showed until `t` changes, so a `t` that stayed would keep
 * the empty text. Effects therefore never depend on `t` (`lint/`). A
 * namespace whose strings did not arrive shows nothing the same way, and
 * loads again (`backend`).
 */
function createBrowserI18n(language: Language): I18n {
  const instance = createInstance();
  void instance
    .use(backend)
    .use(i18nextPluralLocales)
    .use(initReactI18next)
    .init({
      ...OPTIONS,
      lng: language,
      ns: ALWAYS,
      partialBundledLanguages: true,
      react: { bindI18n: "languageChanged loaded" },
      appendNamespaceToMissingKey: true,
      parseMissingKeyHandler(missing, defaultValue) {
        const separator = missing.indexOf(":");
        const namespace = missing.slice(0, separator);
        // Not `hasLoadedNamespace`: that also counts a namespace whose strings did not arrive.
        if (!instance.hasResourceBundle(instance.language, namespace)) {
          void instance.loadNamespaces(namespace);
          return "";
        }
        return defaultValue ?? missing.slice(separator + 1);
      },
    });
  instance.on("languageChanged", (next) => {
    applyDocumentLanguage(document.documentElement, normalizeLanguage(next));
  });
  window.addEventListener("online", () => {
    for (const name of notArrived) {
      const [missingLanguage = "", namespace = ""] = name.split("|");
      if (missingLanguage === instance.language) void instance.loadNamespaces(namespace);
    }
  });
  return instance;
}

/**
 * The instance code outside React uses (`i18n.t`): the browser's, or on the
 * server one in Japanese, filled by `loadAllStrings()`.
 */
const i18n =
  typeof document === "undefined"
    ? createServerI18n("ja", {})
    : createBrowserI18n(normalizeLanguage(document.documentElement.lang));

/**
 * The namespaces of some `namespace:key` keys, for `useTranslation(…)` to
 * load before a list of other features' names (the hub, the settings) shows.
 */
export function namespacesOf(keys: readonly string[]): string[] {
  return [...new Set(keys.map((key) => key.slice(0, key.indexOf(":"))))];
}

export function setLanguage(language: Language): void {
  if (!SUPPORTED_LANGUAGES.includes(language)) return;
  // Remembered for the next page the server renders; the page itself changes at once.
  void loadNow(() => import("./cookies")).then(
    ({ writeCookie }) =>
      writeCookie({
        name: LANGUAGE_COOKIE,
        value: language,
        path: "/",
        maxAge: 31_536_000,
        sameSite: "lax",
      }),
    () => {},
  );
  void i18n.changeLanguage(language);
}

export default i18n;
