import { Link } from "@tanstack/react-router";
import { Clapperboard, LayoutGrid, Radio, Zap } from "lucide-react";
import type { ComponentProps } from "react";
import { Page } from "#/components/ui/page";
import { useTranslation } from "#/lib/use-translation";

const FORMATS = [
  { id: "overview", to: "/studio", label: "video:studio.overview.tab", icon: LayoutGrid },
  { id: "video", to: "/studio/videos", label: "video:app.hub", icon: Clapperboard },
  { id: "shorts", to: "/shorts/studio", label: "shorts:hubTile", icon: Zap },
  { id: "live", to: "/studio/live", label: "live:browse.title", icon: Radio },
] as const;

type StudioFormat = (typeof FORMATS)[number]["id"];

export function StudioPage({
  format,
  children,
  ...props
}: Omit<ComponentProps<typeof Page>, "wide"> & { format: StudioFormat }) {
  const { t } = useTranslation(["video", "shorts", "live"]);
  return (
    <Page {...props} wide>
      <nav
        aria-label={t("video:studio.title")}
        className="mb-5 grid w-full max-w-md grid-cols-4 gap-1 rounded-2xl bg-surface-2 p-1"
      >
        {FORMATS.map(({ id, to, label, icon: Icon }) => (
          <Link
            key={id}
            to={to}
            activeOptions={{ exact: true }}
            aria-current={format === id ? "page" : undefined}
            className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-1 text-sm font-black text-ink-soft hover:bg-surface aria-[current=page]:bg-brand aria-[current=page]:text-on-brand"
          >
            <Icon aria-hidden className="hidden size-4 shrink-0 sm:block" />
            {t(label)}
          </Link>
        ))}
      </nav>
      {children}
    </Page>
  );
}
