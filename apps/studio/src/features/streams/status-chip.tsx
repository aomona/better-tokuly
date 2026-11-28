import { live } from "@tokuly/api";
import { useTranslation } from "react-i18next";
import { cn } from "#/lib/cn";

const { StreamStatus } = live;

/** Where a stream stands: on air, waiting (with or without the encoder's picture), over. */
export function StatusChip({
  status,
  encoderConnected,
}: {
  status: live.StreamStatus;
  encoderConnected?: boolean;
}) {
  const { t } = useTranslation("live");
  const [key, tone] =
    status === StreamStatus.LIVE
      ? (["live", "bg-live text-white"] as const)
      : status === StreamStatus.ENDED
        ? (["ended", "bg-surface-3 text-ink-soft"] as const)
        : encoderConnected
          ? (["preview", "bg-sun text-[#17122b]"] as const)
          : (["upcoming", "bg-brand-soft text-brand-strong"] as const);
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-xs font-black",
        tone,
      )}
      data-testid="stream-status"
      data-status={key}
    >
      {t(`status.${key}`)}
    </span>
  );
}
