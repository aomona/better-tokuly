import type { ReactNode } from "react";
import { Markdown } from "./markdown-view";
import {
  type AnnouncementContent,
  CategoryBadge,
  imageUrl,
  PinnedBadge,
  PublishedDate,
} from "./parts";

/** An announcement in full: header image, labels, title and the Markdown body. */
export function AnnouncementArticle({
  announcement,
  footer,
}: {
  announcement: AnnouncementContent;
  footer?: ReactNode;
}) {
  const image = imageUrl(announcement.image, 720);
  return (
    <article className="sticker overflow-hidden rounded-card bg-surface">
      {image && (
        <div
          className="aspect-[16/7] w-full border-b-[2.5px] border-ink bg-surface-3"
          style={{ background: announcement.image?.dominantColor || undefined }}
        >
          <img src={image} alt="" className="size-full object-cover" decoding="async" />
        </div>
      )}
      <div className="p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          {announcement.pinned && <PinnedBadge />}
          <CategoryBadge category={announcement.category} />
          <PublishedDate at={announcement.publishedAt} />
        </div>
        <h1 className="mt-3 text-2xl leading-snug font-black sm:text-3xl">{announcement.title}</h1>
        <Markdown source={announcement.body} className="mt-5" />
        {footer}
      </div>
    </article>
  );
}
