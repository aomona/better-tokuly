import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { common } from "@tokuly/api";
import { liveKeys } from "@tokuly/core/live";
import { Ban, Timer } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "#/components/button";
import { Dialog } from "#/components/dialog";
import { chatClient } from "#/lib/api";
import { cn } from "#/lib/cn";
import { errorMessage } from "#/lib/errors";

/** How long a timeout lasts, in seconds; 0 is a ban for good. `key` is `moderation.duration.<key>`. */
const DURATIONS = [
  { seconds: 60, key: "minute" },
  { seconds: 600, key: "tenMinutes" },
  { seconds: 3600, key: "hour" },
  { seconds: 86_400, key: "day" },
  { seconds: 0, key: "ban" },
] as const;

/** Times a person out of the channel's chats, or bans them for good. */
export function RestrictDialog({
  channelId,
  user,
  onClose,
}: {
  channelId: string;
  /** The person to restrict; `null` closes the dialog. */
  user: common.UserSummary | null;
  onClose(): void;
}) {
  const { t } = useTranslation("live");
  const queryClient = useQueryClient();
  const [seconds, setSeconds] = useState<number>(600);
  const [reason, setReason] = useState("");
  const [deleteMessages, setDeleteMessages] = useState(false);
  const restrict = useMutation({
    mutationFn: (target: common.UserSummary) =>
      chatClient().restrictChatUser({
        channelId,
        userId: target.id,
        durationSeconds: seconds,
        reason: reason.trim(),
        deleteMessages,
      }),
    onSuccess: (_, target) => {
      toast.success(
        t(seconds === 0 ? "moderation.banned" : "moderation.timedOut", {
          name: target.displayName,
        }),
      );
      void queryClient.invalidateQueries({ queryKey: liveKeys.restrictions(channelId) });
      setReason("");
      setDeleteMessages(false);
      onClose();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const name = user?.displayName ?? "";
  return (
    <Dialog
      open={user !== null}
      onClose={onClose}
      title={t("moderation.restrictTitle", { name })}
      description={t("moderation.restrictLead")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t("common:actions.cancel")}
          </Button>
          <Button
            variant="danger"
            loading={restrict.isPending}
            icon={seconds === 0 ? <Ban /> : <Timer />}
            onClick={() => user && restrict.mutate(user)}
          >
            {t(seconds === 0 ? "moderation.ban" : "moderation.timeout")}
          </Button>
        </>
      }
    >
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-2 text-sm font-bold text-ink-soft">
          {t("moderation.durationLabel")}
        </legend>
        {DURATIONS.map((option) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={seconds === option.seconds}
            onClick={() => setSeconds(option.seconds)}
            className={cn(
              "h-9 rounded-full border-2 px-3.5 text-sm font-black",
              seconds === option.seconds
                ? "border-ink bg-sun text-[#17122b]"
                : "border-line bg-surface text-ink-soft hover:text-ink",
            )}
          >
            {t(`moderation.duration.${option.key}`)}
          </button>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        {t("moderation.reason")}
        <input
          className="h-11 rounded-control border-2 border-line bg-surface px-3 font-medium"
          value={reason}
          maxLength={200}
          onChange={(event) => setReason(event.target.value)}
        />
        <span className="text-xs font-medium text-ink-faint">{t("moderation.reasonHint")}</span>
      </label>
      <label className="flex items-start gap-2 text-sm font-bold">
        <input
          type="checkbox"
          className="mt-0.5 size-4 accent-[var(--brand)]"
          checked={deleteMessages}
          onChange={(event) => setDeleteMessages(event.target.checked)}
        />
        <span>
          {t("moderation.deleteMessages")}
          <span className="block text-xs font-medium text-ink-faint">
            {t("moderation.deleteMessagesHint")}
          </span>
        </span>
      </label>
    </Dialog>
  );
}
