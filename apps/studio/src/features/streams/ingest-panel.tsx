import { useMutation, useQueryClient } from "@tanstack/react-query";
import { maskSecret, maskUrl } from "@tokuly/core/live";
import { Check, Copy, Eye, EyeOff, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button, IconButton } from "#/components/button";
import { ConfirmDialog } from "#/components/dialog";
import { streamClient } from "#/lib/api";
import { copyText } from "#/lib/desktop";
import { errorMessage } from "#/lib/errors";
import { ingestKey, useIngestInfo } from "./queries";

/**
 * What OBS needs: the RTMP server and the stream key, plus SRT and WHIP.
 * Whatever carries the key stays masked until asked for, copies without
 * being shown, and can be replaced, which cuts off the old one.
 */
export function IngestPanel({ streamId }: { streamId: string }) {
  const { t } = useTranslation("live");
  const queryClient = useQueryClient();
  const query = useIngestInfo(streamId);
  const [rotating, setRotating] = useState(false);
  const rotate = useMutation({
    mutationFn: () => streamClient().rotateStreamKey({ streamId }),
    onSuccess: ({ ingest }) => {
      queryClient.setQueryData(ingestKey(streamId), ingest ?? null);
      setRotating(false);
      toast.success(t("ingest.rotated"));
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const ingest = query.data;
  if (query.isPending) return <div className="h-40 animate-pulse rounded-2xl bg-surface-2" />;
  if (!ingest)
    return (
      <p
        role="alert"
        className="rounded-2xl bg-surface-2 px-4 py-3 text-sm font-bold text-ink-soft"
      >
        {query.error ? errorMessage(query.error) : t("ingest.unavailable")}
      </p>
    );
  return (
    <div className="flex flex-col gap-3" data-testid="ingest-panel">
      <p className="text-sm text-ink-soft">{t("ingest.lead")}</p>
      <Field
        label={t("ingest.rtmpServer")}
        value={ingest.rtmpServerUrl}
        shown={ingest.rtmpServerUrl}
      />
      <Field
        label={t("ingest.streamKey")}
        value={ingest.rtmpStreamKey}
        shown={maskSecret(ingest.rtmpStreamKey)}
        secret
        testId="stream-key"
      />
      <p className="-mt-1 text-xs font-bold text-danger">{t("ingest.streamKeyHint")}</p>
      <details className="group">
        <summary className="cursor-pointer text-sm font-black text-ink-soft">
          {t("ingest.other")}
        </summary>
        <div className="mt-3 flex flex-col gap-3">
          <Field
            label={t("ingest.srt")}
            value={ingest.srtUrl}
            shown={maskUrl(ingest.srtUrl)}
            secret
          />
          <Field label={t("ingest.whip")} value={ingest.whipUrl} shown={ingest.whipUrl} />
          <Field
            label={t("ingest.whipToken")}
            value={ingest.whipBearerToken}
            shown={maskSecret(ingest.whipBearerToken)}
            secret
          />
        </div>
      </details>
      <div className="flex items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3">
        <p className="min-w-0 flex-1 text-sm text-ink-soft">{t("ingest.rotateLead")}</p>
        <Button
          variant="secondary"
          size="sm"
          icon={<RefreshCw />}
          onClick={() => setRotating(true)}
        >
          {t("ingest.rotate")}
        </Button>
      </div>
      <ConfirmDialog
        open={rotating}
        onClose={() => setRotating(false)}
        title={t("ingest.rotateTitle")}
        description={t("ingest.rotateBody")}
        confirmLabel={t("ingest.rotate")}
        loading={rotate.isPending}
        onConfirm={() => rotate.mutate()}
      />
    </div>
  );
}

/** One line of the panel: a label, the value (masked when `secret`), copy and show. */
function Field({
  label,
  value,
  shown,
  secret,
  testId,
}: {
  label: string;
  value: string;
  /** What is shown while the secret is hidden. */
  shown: string;
  secret?: boolean;
  testId?: string;
}) {
  const { t } = useTranslation("live");
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  if (!value) return null;
  return (
    <div className="flex flex-col gap-1" data-testid={testId}>
      <span className="text-xs font-black text-ink-soft">{label}</span>
      <div className="flex h-11 items-center gap-1 rounded-control border-2 border-line bg-surface pr-1 pl-3">
        <code
          className={`min-w-0 flex-1 truncate text-sm ${revealed ? "selectable" : ""}`}
          data-testid={testId && `${testId}-value`}
        >
          {secret && !revealed ? shown : value}
        </code>
        {secret && (
          <IconButton
            label={t(revealed ? "secret.hide" : "secret.show", { label })}
            onClick={() => setRevealed(!revealed)}
          >
            {revealed ? <EyeOff /> : <Eye />}
          </IconButton>
        )}
        <IconButton
          label={t("secret.copy", { label })}
          onClick={async () => {
            if (!(await copyText(value))) return;
            setCopied(true);
            toast.success(t("secret.copied", { label }));
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? <Check /> : <Copy />}
        </IconButton>
      </div>
    </div>
  );
}
