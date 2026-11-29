import { Link } from "@tanstack/react-router";
import { type notes, toMillis } from "@tokuly/api";
import { hostOf } from "@tokuly/core/federation";
import { ExternalLink, EyeOff, Flag, Globe, ImageIcon } from "lucide-react";
import { useState } from "react";
import { ReportDialog } from "#/features/engagement";
import { cn } from "#/lib/cn";
import { useTranslation } from "#/lib/use-translation";
import { noteSubject } from "./note-actions";
import { NoteRichText } from "./rich-text";
import { noteAge, noteDateTime, useClock } from "./time";

/**
 * A post from another server in the following timeline: who wrote it there and
 * when, its text, and the ways out — to its own server, to its author's
 * profile here, a report. Read-only: no likes, renotes or replies, and no
 * pictures (they stay on its server: a link says there are some).
 */
export function RemoteNoteCard({ note, className }: { note: notes.Note; className?: string }) {
  const { t, i18n } = useTranslation("federation");
  const [revealed, setRevealed] = useState(false);
  const [reporting, setReporting] = useState(false);
  useClock();
  const origin = note.remote;
  if (!origin) return null;
  const posted = toMillis(note.createdAt);
  const name = note.author?.displayName || origin.address;

  return (
    <article
      data-testid="remote-note"
      className={cn(
        "rounded-[1.25rem] border-2 border-line bg-surface px-3.5 pt-3 pb-2",
        className,
      )}
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
        <Link to="/fediverse/$address" params={{ address: origin.address }} aria-label={name}>
          <span
            aria-hidden
            className="grid size-10 place-items-center rounded-full bg-sky font-black text-[#17122b]"
          >
            {name.replace(/^@/, "").slice(0, 1).toUpperCase()}
          </span>
        </Link>
        <div className="min-w-0">
          <header className="flex items-baseline gap-1.5">
            <Link
              to="/fediverse/$address"
              params={{ address: origin.address }}
              className="max-w-[55%] shrink-0 truncate font-black hover:underline"
            >
              {name}
            </Link>
            <span className="min-w-0 truncate text-sm text-ink-faint">{origin.address}</span>
            <span aria-hidden className="text-ink-faint">
              ·
            </span>
            <a
              href={origin.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="shrink-0 text-sm text-ink-faint hover:underline"
              title={noteDateTime(posted, i18n.language)}
            >
              <time dateTime={new Date(posted).toISOString()}>
                {noteAge(posted, i18n.language)}
              </time>
            </a>
          </header>
          <p className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-sky/40 px-2 py-0.5 text-[11px] font-black text-ink-soft">
            <Globe className="size-3" aria-hidden />
            {t("remote.badge")}
          </p>
          {note.contentWarning && !revealed ? (
            <div className="mt-2 flex items-center gap-3 rounded-2xl border-2 border-dashed border-line bg-surface-2 px-3 py-3">
              <EyeOff className="size-5 shrink-0 text-ink-soft" />
              <p className="min-w-0 flex-1 text-sm font-bold text-ink-soft">
                {note.contentWarningText || t("remote.sensitive")}
              </p>
              <button
                type="button"
                onClick={() => setRevealed(true)}
                className="sticker-sm pressable h-8 shrink-0 rounded-full bg-surface px-3 text-sm font-black"
              >
                {t("remote.reveal")}
              </button>
            </div>
          ) : (
            <>
              <NoteRichText note={note} className="mt-1 text-[15px] leading-relaxed" />
              {origin.hasMedia && (
                <a
                  href={origin.url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="mt-2 flex items-center gap-2 rounded-2xl bg-surface-2 px-3 py-2.5 text-sm font-bold text-ink-soft hover:text-ink"
                >
                  <ImageIcon className="size-4 shrink-0" aria-hidden />
                  {t("remote.media")}
                </a>
              )}
            </>
          )}
          <footer className="mt-1.5 -mx-1.5 flex items-center gap-1">
            <a
              href={origin.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-2 text-sm font-bold text-ink-soft hover:bg-surface-2 hover:text-ink"
            >
              <ExternalLink className="size-4" aria-hidden />
              {t("remote.open")}
              <span className="font-normal text-ink-faint">{hostOf(origin.url)}</span>
            </a>
            <span className="flex-1" />
            <button
              type="button"
              onClick={() => setReporting(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-2 text-sm font-bold text-ink-faint hover:bg-surface-2 hover:text-danger"
            >
              <Flag className="size-4" aria-hidden />
              {t("remote.report")}
            </button>
          </footer>
        </div>
      </div>
      <ReportDialog
        subject={noteSubject(note.id)}
        open={reporting}
        onOpenChange={setReporting}
        label={t("remote.reportLabel", { address: origin.address })}
      />
    </article>
  );
}
