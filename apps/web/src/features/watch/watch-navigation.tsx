import { Link } from "@tanstack/react-router";
import { Clapperboard, Radio, Zap } from "lucide-react";
import { cn } from "#/lib/cn";
import { useTranslation } from "#/lib/use-translation";

const destinations = [
  { to: "/watch", name: "video:app.hub", icon: Clapperboard },
  { to: "/shorts", name: "shorts:hubTile", icon: Zap },
  { to: "/live", name: "live:browse.title", icon: Radio },
] as const;

export function WatchNavigation({ overlay = false }: { overlay?: boolean }) {
  const { t } = useTranslation(["common", "video", "shorts", "live"]);
  return (
    <nav
      aria-label={t("common:nav.watch")}
      className={cn(
        "grid w-full max-w-sm grid-cols-3 gap-1 rounded-2xl p-1",
        overlay ? "pointer-events-auto bg-black/60 backdrop-blur-sm" : "bg-surface-2",
      )}
    >
      {destinations.map(({ to, name, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          activeOptions={{ exact: true, includeSearch: false }}
          className={cn(
            "flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-1 text-sm font-black",
            overlay
              ? "text-white hover:bg-white/20 data-[status=active]:bg-white data-[status=active]:text-black"
              : "text-ink-soft hover:bg-surface data-[status=active]:bg-brand data-[status=active]:text-on-brand",
          )}
        >
          <Icon aria-hidden className="size-4 shrink-0" />
          {t(name)}
        </Link>
      ))}
    </nav>
  );
}
