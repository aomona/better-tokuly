import { useQueryClient } from "@tanstack/react-query";
import { live } from "@tokuly/api";
import { refreshStream } from "@tokuly/core/live";
import { Film, PlayCircle } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "#/components/button";
import { WEB_URL } from "#/lib/config";
import { openInBrowser } from "#/lib/desktop";

const { ArchiveStatus } = live;

/** How often a stream whose archive is being made is read again. */
const ARCHIVE_POLL_MS = 5000;

/**
 * An ended stream's archive (`archive_status`, `archive_video_id`): being
 * made (read again until it is decided), failed, none (archiving was off or
 * nothing was recorded), or ready, when it opens on the web: the stream's
 * page plays it with the chat replayed beside it, and the video page is
 * where it is shared, edited or deleted. The video reports its own
 * transcoding there.
 */
export function ArchivePanel({ stream }: { stream: live.Stream }) {
  const { t } = useTranslation("studio");
  const queryClient = useQueryClient();
  const streamId = stream.summary?.id ?? "";
  const pending =
    stream.archiveStatus === ArchiveStatus.PENDING ||
    stream.archiveStatus === ArchiveStatus.PROCESSING;
  useEffect(() => {
    if (!pending || !streamId) return;
    const timer = setInterval(() => refreshStream(queryClient, streamId), ARCHIVE_POLL_MS);
    return () => clearInterval(timer);
  }, [pending, queryClient, streamId]);

  const ready = stream.archiveStatus === ArchiveStatus.READY && stream.archiveVideoId !== "";
  const failed = stream.archiveStatus === ArchiveStatus.FAILED;
  return (
    <section
      className="flex flex-col gap-3 rounded-card bg-surface p-4"
      data-testid="archive"
      data-status={ready ? "ready" : pending ? "pending" : failed ? "failed" : "none"}
    >
      <h2 className="flex items-center gap-2 font-black">
        <Film className="size-5 text-brand" />
        {t("archive.title")}
      </h2>
      {ready ? (
        <>
          <p className="text-sm text-ink-soft">{t("archive.readyLead")}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              icon={<PlayCircle />}
              onClick={() => void openInBrowser(`${WEB_URL}/live/${stream.summary?.shortId}`)}
            >
              {t("archive.watch")}
            </Button>
            <Button
              variant="secondary"
              onClick={() => void openInBrowser(`${WEB_URL}/watch/${stream.archiveVideoId}`)}
            >
              {t("live:archive.open")}
            </Button>
          </div>
        </>
      ) : (
        <p className={failed ? "text-sm font-bold text-danger" : "text-sm text-ink-soft"}>
          {pending
            ? t("live:archive.processing")
            : failed
              ? t("live:archive.failed")
              : t("archive.none")}
        </p>
      )}
    </section>
  );
}
