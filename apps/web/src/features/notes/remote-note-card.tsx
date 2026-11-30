import { Link } from "@tanstack/react-router";
import { notes, toMillis } from "@tokuly/api";
import { hostOf } from "@tokuly/core/federation";
import { ExternalLink, EyeOff, Flag, Globe, ImageIcon } from "lucide-react";
import { useState } from "react";
import { Avatar } from "#/components/ui/avatar";
import { ReportDialog } from "#/features/engagement";
import { RemoteEmojiText } from "#/features/federation/remote-emoji-text";
import { cn } from "#/lib/cn";
import { useTranslation } from "#/lib/use-translation";
import { noteSubject } from "./note-actions";
import { NoteRichText } from "./rich-text";
import { noteAge, noteDateTime, useClock } from "./time";

/**
 * A post from another server in the following timeline: who wrote it there and
 * when, its text, and the ways out — to its own server, to its author's
 * profile here, a report. Read-only: no likes, renotes or replies. Its
 * pictures come through this server, its videos and recordings are streamed
 * by it; anything more stays on its server (a link says so).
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
          <Avatar user={note.author} size="md" />
        </Link>
        <div className="min-w-0">
          <header className="flex items-baseline gap-1.5">
            <Link
              to="/fediverse/$address"
              params={{ address: origin.address }}
              className="max-w-[55%] shrink-0 truncate font-black hover:underline"
            >
              <RemoteEmojiText text={name} emojis={origin.authorEmojis} />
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
              {origin.images.length > 0 && <RemoteImages images={origin.images} />}
              {origin.media.length > 0 && <RemoteMediaList media={origin.media} />}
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
              className="inline-flex h-8 min-w-0 items-center gap-1.5 rounded-full px-2 text-sm font-bold whitespace-nowrap text-ink-soft hover:bg-surface-2 hover:text-ink"
            >
              <ExternalLink className="size-4 shrink-0" aria-hidden />
              {t("remote.open")}
              <span className="truncate font-normal text-ink-faint">{hostOf(origin.url)}</span>
            </a>
            <span className="flex-1" />
            <button
              type="button"
              onClick={() => setReporting(true)}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2 text-sm font-bold whitespace-nowrap text-ink-faint hover:bg-surface-2 hover:text-danger"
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
        remote
      />
    </article>
  );
}

/**
 * A post's pictures, as this server serves them (fetched from the other
 * server and re-encoded by the image proxy, never loaded from there), with
 * their descriptions. A tap opens one full size in a new tab.
 */
function RemoteImages({ images }: { images: notes.RemoteImage[] }) {
  return (
    <div
      data-testid="remote-images"
      className={cn(
        "mt-2 grid gap-1.5 overflow-hidden rounded-2xl",
        images.length > 1 && "grid-cols-2",
      )}
    >
      {images.map((picture, index) =>
        picture.image?.url ? (
          <RemotePicture
            key={`${picture.image.url}-${index}`}
            picture={picture}
            index={index}
            count={images.length}
          />
        ) : null,
      )}
    </div>
  );
}

/**
 * One picture, named by its description or, without one, like the pictures
 * of our own notes; one that does not load (its server is down) leaves its
 * description.
 */
function RemotePicture({
  picture,
  index,
  count,
}: {
  picture: notes.RemoteImage;
  index: number;
  count: number;
}) {
  const { t } = useTranslation("federation");
  const [failed, setFailed] = useState(false);
  const image = picture.image;
  if (!image) return null;
  const square = count > 1;
  const label = picture.alt || t("notes:media.open", { index: index + 1, count });
  if (failed)
    return (
      <div
        className={cn(
          "flex items-center justify-center gap-2 bg-surface-2 p-3 text-sm text-ink-faint",
          square ? "aspect-square" : "h-24",
        )}
      >
        <ImageIcon className="size-4 shrink-0" aria-hidden />
        <span className="line-clamp-3">{picture.alt}</span>
      </div>
    );
  return (
    <a href={image.url} target="_blank" rel="noopener noreferrer" aria-label={label}>
      <img
        src={image.url}
        alt={label}
        title={picture.alt || undefined}
        loading="lazy"
        width={image.width || undefined}
        height={image.height || undefined}
        onError={() => setFailed(true)}
        className={cn("w-full bg-surface-2 object-cover", square ? "aspect-square" : "max-h-96")}
      />
    </a>
  );
}

/**
 * A post's videos and recordings, streamed by this server (never loaded
 * from the other one), in the browser's own players. One that turns out
 * not to play leaves its description and a word about the original.
 */
function RemoteMediaList({ media }: { media: notes.RemoteMedia[] }) {
  return (
    <div data-testid="remote-media" className="mt-2 flex flex-col gap-1.5">
      {media.map((item, index) => (
        <RemoteMediaItem key={`${item.url}-${index}`} item={item} />
      ))}
    </div>
  );
}

function RemoteMediaItem({ item }: { item: notes.RemoteMedia }) {
  const { t } = useTranslation("federation");
  const [failed, setFailed] = useState(false);
  const audio = item.kind === notes.RemoteMediaKind.AUDIO;
  const label = item.alt || t(audio ? "remote.audio" : "remote.video");
  if (failed)
    return (
      <div className="flex items-center gap-2 rounded-2xl bg-surface-2 p-3 text-sm text-ink-faint">
        <ImageIcon className="size-4 shrink-0" aria-hidden />
        <span className="line-clamp-3">
          {item.alt && `${item.alt} — `}
          {t("remote.unplayable")}
        </span>
      </div>
    );
  if (audio)
    return (
      <audio
        controls
        preload="none"
        src={item.url}
        aria-label={label}
        title={item.alt || undefined}
        onError={() => setFailed(true)}
        className="w-full"
      />
    );
  return (
    <video
      controls
      playsInline
      preload="metadata"
      src={item.url}
      aria-label={label}
      title={item.alt || undefined}
      onError={() => setFailed(true)}
      style={
        item.width && item.height ? { aspectRatio: `${item.width} / ${item.height}` } : undefined
      }
      className="max-h-96 w-full rounded-2xl bg-black object-contain"
    />
  );
}
