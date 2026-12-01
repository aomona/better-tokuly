import { Link } from "@tanstack/react-router";
import { imageUrl } from "@tokuly/core/media";
import { formatterLocale } from "@tokuly/i18n/language";
import { ChevronRight, Clapperboard, Plus, Radio, Zap } from "lucide-react";
import { useState } from "react";
import { Button } from "#/components/ui/button";
import { Chip } from "#/components/ui/card";
import { EmptyState, Skeleton } from "#/components/ui/page";
import { Tabs } from "#/components/ui/tabs";
import { EmojiText } from "#/features/emoji";
import { useAccountTimeZone } from "#/lib/account-time";
import { errorMessage } from "#/lib/errors";
import { useTranslation } from "#/lib/use-translation";
import { ChannelHeading } from "./channel-heading";
import { ChannelPicker } from "./channel-picker";
import { useStudioChannel } from "./channel-selection";
import { RECENT_PER_FORMAT, useOverviewWork } from "./overview-data";
import {
  filterWork,
  recentWork,
  type StudioWork,
  type WorkFilter,
  workDestination,
} from "./overview-model";
import { StudioPage } from "./studio-page";
import { StudioWelcome } from "./studio-welcome";

const CREATE_ACTIONS = [
  { to: "/studio/upload", label: "video:studio.upload.action", icon: Clapperboard },
  { to: "/shorts/new", label: "shorts:bar.post", icon: Zap },
  { to: "/studio/live/new", label: "live:studio.new", icon: Radio },
] as const;

const FORMAT = {
  video: { icon: Clapperboard, label: "video:app.hub" },
  shorts: { icon: Zap, label: "shorts:hubTile" },
  live: { icon: Radio, label: "live:browse.title" },
} as const;

const STATE_COLOR = {
  draft: "bg-surface-3 text-ink",
  processing: "bg-brand-soft text-brand-strong",
  failed: "bg-danger/10 text-danger",
  scheduled: "bg-sun text-[#17122b]",
  published: "bg-lime text-[#17122b]",
  live: "bg-live text-white",
  ended: "bg-surface-3 text-ink-soft",
} as const;

export function StudioOverview() {
  const { t } = useTranslation("video");
  const { query, channels, channel, maxChannels } = useStudioChannel();
  const channelId = channel?.summary?.id;
  if (!query.isPending && !query.isError && !channelId) return <StudioWelcome format="overview" />;
  return (
    <StudioPage format="overview" title={t("studio.title")} back="/watch">
      {query.isPending ? (
        <Skeleton className="h-80 rounded-card" />
      ) : query.isError ? (
        <EmptyState
          emoji="😵‍💫"
          title={errorMessage(query.error, { namespace: "video" })}
          action={<Button onClick={() => void query.refetch()}>{t("common:actions.retry")}</Button>}
        />
      ) : channel && channelId ? (
        <>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <ChannelPicker channels={channels} selectedId={channelId} className="sm:flex-1" />
            {channels.length < maxChannels && (
              <Link
                to="/studio/channels/new"
                className="inline-flex min-h-9 shrink-0 items-center gap-1.5 self-end rounded-full px-2 text-sm font-bold text-brand-strong hover:bg-surface-2 sm:self-center"
              >
                <Plus className="size-4" aria-hidden />
                {t("studio.overview.moreChannels")}
              </Link>
            )}
          </div>
          <ChannelHeading channel={channel} compact />
          <div className="mt-5">
            <CreateActions />
          </div>
          <RecentWork key={channelId} channelId={channelId} />
        </>
      ) : null}
    </StudioPage>
  );
}

function CreateActions() {
  const { t } = useTranslation(["video", "shorts", "live"]);
  return (
    <nav className="grid grid-cols-3 gap-2" aria-label={t("video:studio.overview.create")}>
      {CREATE_ACTIONS.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          className="pressable sticker-sm flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl bg-surface px-1.5 py-1 text-center text-xs leading-tight font-black hover:bg-surface-2 sm:min-h-11 sm:flex-row sm:justify-start sm:gap-2.5 sm:px-3.5 sm:text-left sm:text-sm"
        >
          <Icon className="size-4 shrink-0 text-brand-strong sm:size-5" aria-hidden />
          {t(label)}
        </Link>
      ))}
    </nav>
  );
}

function RecentWork({ channelId }: { channelId: string }) {
  const { t } = useTranslation("video");
  const [filter, setFilter] = useState<WorkFilter>("all");
  const { videos, shortItems, streams } = useOverviewWork(channelId);
  const queries = [videos, shortItems, streams];
  const failed = queries.filter((query) => query.isError);
  const loading = queries.some((query) => query.isPending);
  const items = filterWork(
    recentWork({
      videos: videos.data ?? [],
      shortItems: shortItems.data ?? [],
      streams: streams.data ?? [],
    }),
    filter,
  );
  return (
    <section className="mt-7" aria-labelledby="recent-studio-work" aria-busy={loading}>
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="recent-studio-work" className="text-lg font-black">
          {t("studio.overview.recent")}
        </h2>
        <p className="text-xs font-bold text-ink-soft">
          {t("studio.overview.scope", { count: RECENT_PER_FORMAT })}
        </p>
      </div>
      <Tabs<WorkFilter>
        className="mb-4"
        value={filter}
        onChange={setFilter}
        items={[
          { value: "all", label: t("studio.overview.filters.all") },
          { value: "attention", label: t("studio.overview.filters.attention") },
          { value: "upcoming", label: t("studio.overview.filters.upcoming") },
        ]}
      />
      {failed.length > 0 && (
        <div
          className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl bg-surface px-3 py-2 text-sm"
          role="status"
        >
          <span className="min-w-0 flex-1">{t("studio.overview.error")}</span>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => void Promise.all(failed.map((query) => query.refetch()))}
          >
            {t("common:actions.retry")}
          </Button>
        </div>
      )}
      {loading && items.length === 0 ? (
        <Skeleton className="h-44 rounded-card" />
      ) : items.length > 0 ? (
        <ul className="divide-y-2 divide-line overflow-hidden rounded-card bg-surface">
          {items.map((item) => (
            <WorkRow key={`${item.format}:${item.id}`} item={item} />
          ))}
        </ul>
      ) : failed.length === 0 ? (
        <EmptyState
          emoji="🎬"
          title={t(filter === "all" ? "studio.overview.empty" : "studio.overview.emptyFiltered")}
        />
      ) : null}
    </section>
  );
}

function WorkRow({ item }: { item: StudioWork }) {
  const { t, i18n } = useTranslation(["video", "shorts", "live"]);
  const zone = useAccountTimeZone();
  const { icon: Icon, label } = FORMAT[item.format];
  const image = imageUrl(item.image, 104);
  const date = item.scheduledAt || item.createdAt;
  return (
    <li>
      <Link
        {...workDestination(item)}
        className="flex min-h-18 items-center gap-3 px-3 py-2.5 hover:bg-surface-2 sm:px-4"
      >
        <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-surface-3">
          {image ? (
            <img src={image} alt="" loading="lazy" className="size-full object-cover" />
          ) : (
            <Icon aria-hidden className="size-5 text-ink-soft" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-black">
            <EmojiText text={item.title || t("video:studio.overview.untitled")} />
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold text-ink-soft">
            {t(label)}
            <Chip className={STATE_COLOR[item.state]}>
              {t(`video:studio.overview.states.${item.state}`)}
            </Chip>
            {date > 0 && (
              <time dateTime={new Date(date).toISOString()}>
                {new Intl.DateTimeFormat(formatterLocale(i18n.language, Intl.DateTimeFormat), {
                  timeZone: zone,
                  dateStyle: "medium",
                  ...(item.scheduledAt ? { timeStyle: "short" } : {}),
                }).format(date)}
              </time>
            )}
          </span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-ink-faint" aria-hidden />
      </Link>
    </li>
  );
}
