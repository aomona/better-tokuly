import { Link, useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { backFallback } from "#/lib/back-path";
import { cn } from "#/lib/cn";
import { useTranslation } from "#/lib/use-translation";

/**
 * Where the header's "back" goes: a route, or `{ fallback }` for a page that
 * is opened from many places — it returns to wherever the person came from,
 * and to `fallback` when the page was opened directly (a shared link, a reload).
 */
export type BackTarget = string | { fallback: string };

/**
 * Where "back" goes by default, from the route being shown: every page below
 * a top-level destination leads back, the tab pages themselves do not.
 */
export function useDefaultBack(): BackTarget | undefined {
  const router = useRouter();
  const match = useRouterState({ select: (state) => state.matches.at(-1) });
  if (!match?.routeId.startsWith("/_app/")) return undefined;
  const fallback = backFallback(
    match.fullPath,
    match.params as Record<string, string>,
    (pattern) => pattern in router.routesByPath,
  );
  return fallback === undefined ? undefined : { fallback };
}

/**
 * Standard scrolling page inside the app shell: a sticky header and a
 * centered column. Use for every non-map screen so they line up. The header
 * has a way back unless the page is a top-level destination; `back` says
 * where it goes when that is not the page before it.
 */
export function Page({
  title,
  back,
  actions,
  children,
  wide,
}: {
  title: ReactNode;
  back?: BackTarget;
  actions?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  const defaultBack = useDefaultBack();
  const backTarget = back ?? defaultBack;
  return (
    <div className="h-full overflow-y-auto">
      <header className="glass sticky top-0 z-20 border-b-2 border-line">
        <div
          className={cn(
            "mx-auto flex h-16 items-center gap-3 px-4",
            wide ? "max-w-6xl" : "max-w-2xl",
          )}
        >
          {backTarget !== undefined && <BackButton to={backTarget} />}
          <h1 className="min-w-0 flex-1 truncate text-xl font-black">{title}</h1>
          {actions}
        </div>
      </header>
      {/* Room below the last control on phones: the tab bar, and a toast that may sit above it. */}
      <div className={cn("mx-auto px-4 pt-4 pb-44 md:pb-10", wide ? "max-w-6xl" : "max-w-2xl")}>
        {children}
      </div>
    </div>
  );
}

const BACK_CLASS = "grid size-9 place-items-center rounded-full hover:bg-surface-2";

/** The header's way back (see `BackTarget`). */
export function BackButton({ to }: { to: BackTarget }) {
  const router = useRouter();
  const navigate = useNavigate();
  const { t } = useTranslation("common");
  if (typeof to === "string") {
    return (
      <Link to={to} aria-label={t("actions.back")} className={BACK_CLASS}>
        <ChevronLeft className="size-6 rtl:scale-x-[-1]" />
      </Link>
    );
  }
  return (
    <button
      type="button"
      aria-label={t("actions.back")}
      onClick={() =>
        router.history.canGoBack() ? router.history.back() : void navigate({ to: to.fallback })
      }
      className={BACK_CLASS}
    >
      <ChevronLeft className="size-6 rtl:scale-x-[-1]" />
    </button>
  );
}

/**
 * The way back for a page without a header, whose first thing is a banner or
 * a player: a round button laid over the top-left corner, the page's own
 * `BackButton` otherwise. Nothing on a top-level page.
 */
export function FloatingBack() {
  const back = useDefaultBack();
  if (back === undefined) return null;
  return (
    <div className="absolute top-3 start-3 z-10 rounded-full bg-surface/80 backdrop-blur">
      <BackButton to={back} />
    </div>
  );
}

/** The way back as a row of its own, for a page whose first thing is a player that nothing may cover. */
export function BackRow() {
  const back = useDefaultBack();
  if (back === undefined) return null;
  return (
    <div className="px-2 pt-2 lg:px-0">
      <BackButton to={back} />
    </div>
  );
}

/** Friendly placeholder for lists with nothing in them. */
export function EmptyState({
  emoji,
  title,
  body,
  action,
}: {
  emoji: string;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      <div className="animate-float text-6xl">{emoji}</div>
      <p className="mt-2 text-lg font-black">{title}</p>
      {body && <p className="max-w-xs text-sm leading-relaxed text-ink-soft">{body}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/** A tappable row in a list: leading visual, text, trailing controls. */
export function ListRow({
  leading,
  title,
  subtitle,
  trailing,
  onClick,
  className,
}: {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  onClick?(): void;
  className?: string;
}) {
  const body = (
    <>
      {leading}
      <div className="min-w-0 flex-1 text-start">
        <div className="truncate font-bold">
          <bdi>{title}</bdi>
        </div>
        {subtitle && (
          <div className="truncate text-sm text-ink-soft">
            <bdi>{subtitle}</bdi>
          </div>
        )}
      </div>
      {trailing}
    </>
  );
  const classes = cn(
    "flex w-full items-center gap-3 rounded-2xl px-3 py-2.5",
    onClick && "transition-colors hover:bg-surface-2",
    className,
  );
  return onClick ? (
    <button type="button" onClick={onClick} className={classes}>
      {body}
    </button>
  ) : (
    <div className={classes}>{body}</div>
  );
}

/** Grey shimmer block shown while content loads. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-surface-3", className)} />;
}
