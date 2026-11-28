import { live, toMillis, type video } from "@tokuly/api";
import { formatCount } from "@tokuly/core/video";
import { ExternalLink, Plus, RefreshCw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "#/components/button";
import { cn } from "#/lib/cn";
import { WEB_URL } from "#/lib/config";
import { openInBrowser } from "#/lib/desktop";
import { useChannelStreams } from "./queries";
import { StatusChip } from "./status-chip";

const { StreamStatus } = live;

/** The sidebar: the channel's streams, open ones first, and the way to make one. */
export function StreamList({
  channel,
  selectedId,
  onSelect,
  onCreate,
}: {
  channel: video.Channel;
  selectedId: string;
  onSelect(streamId: string): void;
  onCreate(): void;
}) {
  const { t } = useTranslation("studio");
  const query = useChannelStreams(channel.summary?.id ?? "");
  const streams = query.data ?? [];
  const open = streams.filter((stream) => stream.status !== StreamStatus.ENDED);
  const past = streams.filter((stream) => stream.status === StreamStatus.ENDED);
  return (
    <nav className="flex min-h-0 flex-col gap-3" aria-label={t("streams.title")}>
      <Button icon={<Plus />} onClick={onCreate}>
        {t("create.title")}
      </Button>
      <div className="min-h-0 flex-1 overflow-y-auto" data-testid="stream-list">
        {query.isError ? (
          <Button variant="ghost" size="sm" icon={<RefreshCw />} onClick={() => query.refetch()}>
            {t("streams.reload")}
          </Button>
        ) : !query.isPending && streams.length === 0 ? (
          <p className="px-1 text-sm text-ink-soft">{t("streams.empty")}</p>
        ) : (
          <>
            <Group title={t("live:studio.open")} streams={open} {...{ selectedId, onSelect }} />
            <Group title={t("live:studio.past")} streams={past} {...{ selectedId, onSelect }} />
          </>
        )}
      </div>
    </nav>
  );
}

function Group({
  title,
  streams,
  selectedId,
  onSelect,
}: {
  title: string;
  streams: live.StreamSummary[];
  selectedId: string;
  onSelect(streamId: string): void;
}) {
  const { i18n } = useTranslation();
  if (streams.length === 0) return null;
  return (
    <section className="mb-4">
      <h2 className="mb-1 px-1 text-xs font-black text-ink-faint">{title}</h2>
      <ul className="flex flex-col gap-1">
        {streams.map((stream) => (
          <li key={stream.id}>
            <button
              type="button"
              aria-current={stream.id === selectedId}
              onClick={() => onSelect(stream.id)}
              data-testid="stream-row"
              data-stream-id={stream.id}
              className={cn(
                "flex w-full flex-col gap-1 rounded-2xl px-3 py-2 text-left",
                stream.id === selectedId ? "bg-brand-soft" : "hover:bg-surface-2",
              )}
            >
              <span className="line-clamp-2 text-sm leading-snug font-black">{stream.title}</span>
              <span className="flex items-center gap-2 text-xs font-bold text-ink-faint">
                <StatusChip status={stream.status} />
                {stream.status === StreamStatus.LIVE
                  ? formatCount(i18n.language, stream.viewerCount)
                  : stream.scheduledAt && stream.status === StreamStatus.UPCOMING
                    ? new Date(toMillis(stream.scheduledAt)).toLocaleString(i18n.language, {
                        dateStyle: "short",
                        timeStyle: "short",
                      })
                    : null}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Streaming needs a channel; channels are made on the web. */
export function NoChannel() {
  const { t } = useTranslation("studio");
  return (
    <div className="grid h-full place-items-center p-6" data-testid="no-channel">
      <div className="max-w-sm text-center">
        <p className="text-5xl" aria-hidden>
          📺
        </p>
        <h1 className="mt-3 text-xl font-black">{t("streams.noChannelTitle")}</h1>
        <p className="mt-2 text-sm text-ink-soft">{t("streams.noChannelBody")}</p>
        <Button
          className="mt-5"
          icon={<ExternalLink />}
          onClick={() => void openInBrowser(`${WEB_URL}/studio/channels/new`)}
        >
          {t("streams.openWeb")}
        </Button>
      </div>
    </div>
  );
}
