import { Link } from "@tanstack/react-router";
import type { video } from "@tokuly/api";
import { Eye, Pencil, Star } from "lucide-react";
import { ChannelAvatar, ChannelName, formatCount } from "#/features/video";
import { cn } from "#/lib/cn";
import { useTranslation } from "#/lib/use-translation";

export function ChannelHeading({
  channel,
  compact = false,
}: {
  channel: video.Channel;
  compact?: boolean;
}) {
  const { t } = useTranslation("video");
  const summary = channel.summary;
  if (!summary) return null;
  return (
    <section
      className={cn(
        "sticker mt-3 flex rounded-card bg-surface p-4 sm:items-center",
        compact ? "flex-wrap items-center gap-3" : "flex-col gap-4 sm:flex-row",
      )}
      data-testid="studio-channel"
    >
      <ChannelAvatar channel={summary} size={compact ? "md" : "lg"} outlined />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 text-xl font-black">
          <ChannelName channel={summary} className="max-w-full" />
          {channel.viewer?.isDefault && (
            <span className="inline-flex h-6 items-center gap-1 rounded-full bg-sun px-2.5 text-xs font-black text-[#17122b]">
              <Star className="size-3.5 fill-current" />
              {t("studio.defaultChannel")}
            </span>
          )}
        </p>
        <p className="flex flex-wrap gap-x-3 text-sm font-bold text-ink-soft">
          <span>@{summary.handle}</span>
          <span>
            {t("channel.subscribers", {
              count: Number(summary.subscriberCount),
              formatted: formatCount(summary.subscriberCount),
            })}
          </span>
          <span>
            {t("card.views", {
              count: Number(channel.viewCount),
              formatted: formatCount(channel.viewCount),
            })}
          </span>
        </p>
      </div>
      <div className={cn("flex flex-wrap gap-2", compact && "max-sm:w-full")}>
        <Link
          to="/c/$handle"
          params={{ handle: summary.handle }}
          className="pressable sticker-sm inline-flex h-10 items-center gap-1.5 rounded-full bg-surface px-3 text-sm sm:px-4 font-bold"
        >
          <Eye className="size-4" />
          {t("studio.viewChannel")}
        </Link>
        <Link
          to="/studio/channels/$channelId"
          params={{ channelId: summary.id }}
          className="pressable sticker-sm inline-flex h-10 items-center gap-1.5 rounded-full bg-surface px-3 text-sm sm:px-4 font-bold"
        >
          <Pencil className="size-4" />
          {t("actions.edit")}
        </Link>
      </div>
    </section>
  );
}
