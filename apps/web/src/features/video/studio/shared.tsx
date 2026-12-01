import { type common, toMillis, video } from "@tokuly/api";
import { CircleAlert, Clock3, Loader } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "#/lib/cn";
import { useTranslation } from "#/lib/use-translation";
import { visibilityOption } from "../labels";

const { ProcessingState, VideoStatus } = video;

function Pill({
  tone,
  icon,
  children,
}: {
  tone: "good" | "warn" | "bad" | "plain" | "busy";
  icon?: ReactNode;
  children: ReactNode;
}) {
  const tones = {
    good: "bg-lime text-[#17122b]",
    warn: "bg-sun text-[#17122b]",
    bad: "bg-danger text-white",
    plain: "bg-surface-2 text-ink-soft",
    busy: "bg-brand-soft text-brand-strong",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-black [&>svg]:size-3.5",
        tones[tone],
      )}
    >
      {icon}
      {children}
    </span>
  );
}

/**
 * Where a video stands, as the studio says it: still processing or failed,
 * then draft / scheduled / published, and — once published — who can see it.
 * Every state is spelled out; the colour only backs it up.
 */
export function VideoStateChips({
  summary,
  className,
}: {
  summary: video.VideoSummary;
  className?: string;
}) {
  const { t, i18n } = useTranslation("video");
  const visibility = visibilityOption(summary.visibility as common.Visibility);
  const VisibilityIcon = visibility.icon;
  return (
    <span
      className={cn("flex flex-wrap items-center gap-1.5", className)}
      data-testid="video-state"
    >
      {summary.processing === ProcessingState.PROCESSING && (
        <Pill tone="busy" icon={<Loader className="animate-spin" />}>
          {t("studio.state.processing")}
        </Pill>
      )}
      {summary.processing === ProcessingState.FAILED && (
        <Pill tone="bad" icon={<CircleAlert />}>
          {t("studio.state.failed")}
        </Pill>
      )}
      {summary.status === VideoStatus.DRAFT && <Pill tone="plain">{t("studio.state.draft")}</Pill>}
      {summary.status === VideoStatus.SCHEDULED && (
        <Pill tone="warn" icon={<Clock3 />}>
          {summary.scheduledAt
            ? t("studio.state.scheduledAt", {
                date: new Date(toMillis(summary.scheduledAt)).toLocaleString(i18n.language, {
                  month: "numeric",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                }),
              })
            : t("studio.state.scheduled")}
        </Pill>
      )}
      {summary.status === VideoStatus.PUBLISHED && (
        <Pill tone="good">{t("studio.state.published")}</Pill>
      )}
      {summary.status !== VideoStatus.DRAFT && (
        <Pill tone="plain" icon={<VisibilityIcon />}>
          {t(`visibility.${visibility.key}`)}
        </Pill>
      )}
    </span>
  );
}

/** A titled block of a studio form. */
export function FormSection({
  title,
  lead,
  children,
  className,
}: {
  title: string;
  lead?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("sticker rounded-card bg-surface p-4 sm:p-5", className)}>
      <h2 className="text-lg font-black">{title}</h2>
      {lead && <p className="mt-0.5 text-sm leading-relaxed text-ink-soft">{lead}</p>}
      <div className="mt-4 flex flex-col gap-4">{children}</div>
    </section>
  );
}
