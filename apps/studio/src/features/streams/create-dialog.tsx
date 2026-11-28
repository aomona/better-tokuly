import { timestampFromMs } from "@bufbuild/protobuf/wkt";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { common } from "@tokuly/api";
import { storeStream } from "@tokuly/core/live";
import { CalendarClock, Radio } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "#/components/button";
import { Dialog } from "#/components/dialog";
import { streamClient } from "#/lib/api";
import { errorMessage } from "#/lib/errors";

const { Visibility } = common;

/** The audiences the studio offers; the rest (circles, close friends) stay on the web's form. */
const AUDIENCES = [
  { value: Visibility.PUBLIC, key: "public" },
  { value: Visibility.UNLISTED, key: "unlisted" },
  { value: Visibility.FRIENDS, key: "friends" },
  { value: Visibility.PRIVATE, key: "private" },
] as const;

/** `datetime-local`'s value for a moment, on this computer's clock. */
function localInput(ms: number): string {
  const at = new Date(ms - new Date(ms).getTimezoneOffset() * 60_000);
  return at.toISOString().slice(0, 16);
}

/**
 * Makes a stream on the channel: right away (it goes on air when the encoder
 * connects) or scheduled, which lists it with a countdown.
 */
export function CreateStreamDialog({
  channelId,
  open,
  onClose,
  onCreated,
}: {
  channelId: string;
  open: boolean;
  onClose(): void;
  onCreated(streamId: string): void;
}) {
  const { t } = useTranslation("studio");
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState<common.Visibility>(Visibility.PUBLIC);
  const [scheduled, setScheduled] = useState(false);
  const [when, setWhen] = useState(() => localInput(Date.now() + 60 * 60_000));
  const create = useMutation({
    mutationFn: () =>
      streamClient().createStream({
        channelId,
        title: title.trim(),
        visibility,
        scheduledAt: scheduled ? timestampFromMs(new Date(when).getTime()) : undefined,
      }),
    onSuccess: ({ stream }) => {
      storeStream(queryClient, stream);
      toast.success(t("live:form.created"));
      setTitle("");
      setScheduled(false);
      if (stream?.summary) onCreated(stream.summary.id);
      onClose();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("create.title")}
      description={t("live:form.scheduleLead")}
      footer={
        <Button
          icon={scheduled ? <CalendarClock /> : <Radio />}
          disabled={title.trim() === ""}
          loading={create.isPending}
          onClick={() => create.mutate()}
        >
          {scheduled ? t("create.submitScheduled") : t("create.submit")}
        </Button>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (title.trim()) create.mutate();
        }}
      >
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          {t("create.titleLabel")}
          <input
            className="h-11 rounded-control border-2 border-line bg-surface px-3 font-medium focus:border-brand"
            value={title}
            maxLength={100}
            placeholder={t("live:form.titlePlaceholder")}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          {t("live:form.visibility")}
          <select
            className="h-11 rounded-control border-2 border-line bg-surface px-3 font-medium"
            value={visibility}
            onChange={(event) => setVisibility(Number(event.target.value) as common.Visibility)}
          >
            {AUDIENCES.map((audience) => (
              <option key={audience.key} value={audience.value}>
                {t(`live:visibility.${audience.key}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm font-bold">
          <input
            type="checkbox"
            className="size-4 accent-[var(--brand)]"
            checked={scheduled}
            onChange={(event) => setScheduled(event.target.checked)}
          />
          {t("create.schedule")}
        </label>
        {scheduled && (
          <label className="flex flex-col gap-1.5 text-sm font-bold">
            {t("create.when")}
            <input
              type="datetime-local"
              className="h-11 rounded-control border-2 border-line bg-surface px-3 font-medium"
              value={when}
              onChange={(event) => setWhen(event.target.value)}
            />
          </label>
        )}
      </form>
    </Dialog>
  );
}
