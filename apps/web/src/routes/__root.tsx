import { DirectionProvider } from "@base-ui/react/direction-provider";
import type { QueryClient } from "@tanstack/react-query";
import {
  createRootRouteWithContext,
  HeadContent,
  Outlet,
  Scripts,
  useRouter,
} from "@tanstack/react-router";
import { languageDirection } from "@tokuly/i18n/language";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { I18nextProvider } from "react-i18next";
import { Toaster } from "sonner";
import { PWA_LINKS, PWA_META } from "#/features/pwa/head";
import { BOOT_SCRIPT } from "#/lib/appearance";
import { useBottomSheetHeight } from "#/lib/bottom-sheets";
import { watchForRedeploy } from "#/lib/deploy";
import i18n, { createI18n, normalizeLanguage } from "#/lib/i18n";
import { getRequestStart, type RequestStart } from "#/lib/request-start";
import { useTranslation } from "#/lib/use-translation";
import { startSession } from "#/stores/session";
import appCss from "../styles.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Decided once per page load on the server and handed to the client, so both render the
  // same language, and the session settles without the client reading a cookie.
  loader: () => getRequestStart(),
  staleTime: Number.POSITIVE_INFINITY,
  head: ({ loaderData }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      ...(loaderData
        ? [{ title: loaderData.title }, { name: "description", content: loaderData.description }]
        : []),
      // Theme colour and the tags that make the installed app look like one.
      ...PWA_META,
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      // Icons, the manifest and the launch images.
      ...PWA_LINKS,
    ],
  }),
  shellComponent: RootDocument,
  component: RootComponent,
  notFoundComponent: NotFound,
});

function NotFound() {
  const { t } = useTranslation("common");
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <div className="text-6xl">🧭</div>
        <h1 className="mt-4 text-2xl font-black">{t("document.notFound")}</h1>
        <a
          href="/"
          className="pressable sticker mt-6 inline-flex h-12 items-center rounded-full bg-brand px-6 font-black text-on-brand"
        >
          {t("document.home")}
        </a>
      </div>
    </main>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  // While this module is hot-reloaded in development the loader data can be
  // missing for a moment; the document already says which language it is in.
  const loaded = Route.useLoaderData() as RequestStart | undefined;
  const language =
    loaded?.language ??
    normalizeLanguage(typeof document === "undefined" ? undefined : document.documentElement.lang);
  // Server: a fresh instance per request. Browser: the shared instance, which
  // booted in the same language from <html lang>.
  const instance = typeof window === "undefined" ? createI18n(language) : i18n;
  const nonce = useRouter().options.ssr?.nonce;
  return (
    <html lang={language} dir={languageDirection(language)} suppressHydrationWarning>
      <head>
        {/* static boot script, no user input */}
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        <HeadContent />
      </head>
      <body>
        <I18nextProvider i18n={instance}>
          <LocaleContent initial={loaded}>{children}</LocaleContent>
        </I18nextProvider>
        <Scripts />
      </body>
    </html>
  );
}

function LocaleContent({ children, initial }: { children: ReactNode; initial?: RequestStart }) {
  const { t, i18n } = useTranslation("common");
  const lastTitle = useRef(initial?.title);
  const lastDescription = useRef(initial?.description);
  const language = normalizeLanguage(i18n.language);
  const title = t("document.title");
  const description = t("document.description");
  useEffect(() => {
    if (!initial) return;
    // Leave route-specific metadata (e.g. API docs) in place.
    if (document.title === lastTitle.current) document.title = title;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (meta && meta.content === lastDescription.current) meta.content = description;
    lastTitle.current = title;
    lastDescription.current = description;
  }, [description, initial, title]);
  return <DirectionProvider direction={languageDirection(language)}>{children}</DirectionProvider>;
}

/** Clear of the floating tab bar (and of a composer in its place), plus the home indicator. */
const ABOVE_TAB_BAR = "calc(5.25rem + env(safe-area-inset-bottom))";

/** Whether the phone layout (tab bar, no rail) is showing; `false` until the browser says so. */
function useIsPhone(): boolean {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const update = () => setPhone(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return phone;
}

/** Below this much room above a sheet, toasts would lie on the page's own header: they go to the top. */
const ROOM_ABOVE_SHEET = 200;

/**
 * Where toasts come on a phone. They rise from the bottom and stop above the tab bar, since at
 * the top they would lie on the page header (back, title, menu) for seconds. A sheet standing on
 * the bottom (a dialog, a picker, the map's sheets) has its buttons there, and a finger that
 * touched a toast holds it in place: toasts stop above the sheet, or come at the top when the
 * sheet leaves no room above it.
 */
function usePhoneToastPlace(): { position: "top-center" | "bottom-center"; bottom?: string } {
  const sheet = useBottomSheetHeight();
  if (sheet === 0) return { position: "bottom-center", bottom: ABOVE_TAB_BAR };
  if (window.innerHeight - sheet < ROOM_ABOVE_SHEET) return { position: "top-center" };
  return { position: "bottom-center", bottom: `max(${ABOVE_TAB_BAR}, ${sheet + 12}px)` };
}

function RootComponent() {
  const phone = useIsPhone();
  const phonePlace = usePhoneToastPlace();
  const place = phone ? phonePlace : { position: "top-center" as const };
  const handedOff = (Route.useLoaderData() as RequestStart | undefined)?.handedOff ?? false;
  useEffect(() => {
    startSession({ handedOff });
    return watchForRedeploy();
  }, [handedOff]);
  return (
    <>
      <Outlet />
      {/*
        Phones: see `usePhoneToastPlace`. Wide screens have room next to the header's controls:
        there toasts stay at the top.
        Toasts stack with the newest in front, and a pointer opens the stack by resting on it.
        A finger cannot: on phones they are spread out above the tab bar, so a toast that just
        came (a mission cleared by the check-in) never hides the button of the one before it;
        above a sheet, where room is short, they stay stacked.
      */}
      <Toaster
        position={place.position}
        expand={phone && place.bottom === ABOVE_TAB_BAR}
        offset={place.bottom ? { bottom: place.bottom } : undefined}
        mobileOffset={{
          ...(place.bottom
            ? { bottom: place.bottom }
            : { top: "calc(0.75rem + env(safe-area-inset-top))" }),
          left: 12,
          right: 12,
        }}
        toastOptions={{
          classNames: {
            toast: "!sticker !rounded-2xl !bg-surface !text-ink !font-sans !font-bold",
          },
        }}
      />
    </>
  );
}
