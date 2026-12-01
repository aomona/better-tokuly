import { type common, toMillis, video } from "@tokuly/api";
import { VIDEO_VISIBILITIES } from "@tokuly/core/video";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

const { ProcessingState, VideoStatus } = video;

const TONES = {
  good: { box: "bg-lime", text: "text-[#17122b]" },
  warn: { box: "bg-sun", text: "text-[#17122b]" },
  bad: { box: "bg-danger", text: "text-white" },
  plain: { box: "bg-surface-2", text: "text-ink-soft" },
  busy: { box: "bg-brand-soft", text: "text-brand-strong" },
} as const;

function Pill({ tone, children }: { tone: keyof typeof TONES; children: string }) {
  return (
    <View className={`h-6 justify-center rounded-full px-2.5 ${TONES[tone].box}`}>
      <Text className={`text-xs font-black ${TONES[tone].text}`}>{children}</Text>
    </View>
  );
}

/** The `visibility.<key>` of an audience (the narrowest when it is none we know). */
function visibilityKey(visibility: common.Visibility): string {
  return (VIDEO_VISIBILITIES.find((option) => option.value === visibility) ??
    VIDEO_VISIBILITIES.at(-1))!.key;
}

/**
 * Where a video stands, as the studio says it: still processing or failed,
 * then draft / scheduled / published, and — once it is not a draft — who can
 * see it. Every state is spelled out; the colour only backs it up.
 */
export function VideoStateChips({ summary }: { summary: video.VideoSummary }) {
  const { t, i18n } = useTranslation("video");
  return (
    <View testID="video-state" className="flex-row flex-wrap items-center gap-1.5">
      {summary.processing === ProcessingState.PROCESSING && (
        <Pill tone="busy">{t("studio.state.processing")}</Pill>
      )}
      {summary.processing === ProcessingState.FAILED && (
        <Pill tone="bad">{t("studio.state.failed")}</Pill>
      )}
      {summary.status === VideoStatus.DRAFT && <Pill tone="plain">{t("studio.state.draft")}</Pill>}
      {summary.status === VideoStatus.SCHEDULED && (
        <Pill tone="warn">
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
        <Pill tone="plain">
          {t(`visibility.${visibilityKey(summary.visibility as common.Visibility)}`)}
        </Pill>
      )}
    </View>
  );
}
