import { normalizeHashtag, type TimelineSource } from "@tokuly/core/notes";
import { ListChecks, Radio } from "lucide-react";
import { type CSSProperties, type ReactNode, useState } from "react";
import { Button } from "#/components/ui/button";
import { TextField } from "#/components/ui/field";
import { EmptyState, ListRow, Skeleton } from "#/components/ui/page";
import { errorMessage } from "#/lib/errors";
import { useTranslation } from "#/lib/use-translation";
import { type DeckParams, useDeckColumnTitle } from "#/seams/deck";
import { useTrendingHashtags } from "./api";
import { openCompose } from "./compose-store";
import { useAntenna, useAntennas, useFollowedLists, useList, useLists } from "./lists-api";
import { ScrollScope } from "./shell";
import { Timeline } from "./timeline";

/**
 * Timelines as deck columns (`./deck-column.ts`): the same `<Timeline>` as
 * the notes pages, in a scroller of the column's own.
 */
function TimelineColumn({
  columnId,
  source,
  live = false,
  empty,
}: {
  columnId: string;
  source: TimelineSource;
  live?: boolean;
  empty: ReactNode;
}) {
  const scrollId = `deck-${columnId}`;
  return (
    <div
      data-deck-scroll=""
      data-scroll-restoration-id={scrollId}
      // The "new notes" pill sticks to the top: nothing of a notes page's header is above it here.
      style={{ "--notes-header": "0px" } as CSSProperties}
      className="h-full overflow-y-auto p-2"
    >
      <ScrollScope scrollId={scrollId}>
        <Timeline source={source} live={live} empty={empty} />
      </ScrollScope>
    </div>
  );
}

interface ColumnProps {
  params: DeckParams;
  columnId: string;
}

export function HomeColumn({ columnId }: ColumnProps) {
  const { t } = useTranslation("notes");
  return (
    <TimelineColumn
      columnId={columnId}
      source={{ kind: "home" }}
      live
      empty={<EmptyState emoji="📝" title={t("empty.home")} body={t("empty.homeBody")} />}
    />
  );
}

export function FollowingColumn({ columnId }: ColumnProps) {
  const { t } = useTranslation("notes");
  return (
    <TimelineColumn
      columnId={columnId}
      source={{ kind: "following" }}
      live
      empty={<EmptyState emoji="👀" title={t("empty.following")} body={t("empty.followingBody")} />}
    />
  );
}

export function GlobalColumn({ columnId }: ColumnProps) {
  const { t } = useTranslation("notes");
  return (
    <TimelineColumn
      columnId={columnId}
      source={{ kind: "global" }}
      empty={<EmptyState emoji="🌏" title={t("empty.global")} body={t("empty.globalBody")} />}
    />
  );
}

export function MentionsColumn({ columnId }: ColumnProps) {
  const { t } = useTranslation("notes");
  return (
    <TimelineColumn
      columnId={columnId}
      source={{ kind: "mentions" }}
      live
      empty={<EmptyState emoji="💬" title={t("empty.mentions")} body={t("empty.mentionsBody")} />}
    />
  );
}

export function HashtagColumn({ params, columnId }: ColumnProps) {
  const { t } = useTranslation("notes");
  const tag = normalizeHashtag(params.tag ?? "");
  if (!tag) return <EmptyState emoji="🤔" title={t("tag.invalid")} body={t("tag.invalidBody")} />;
  return (
    <TimelineColumn
      columnId={columnId}
      source={{ kind: "hashtag", tag }}
      empty={
        <EmptyState
          emoji="🏷️"
          title={t("tag.empty", { tag })}
          body={t("tag.emptyBody")}
          action={
            <Button onClick={() => openCompose({ text: `#${tag} ` })}>{t("tag.first")}</Button>
          }
        />
      }
    />
  );
}

export function ListColumn({ params, columnId }: ColumnProps) {
  const { t } = useTranslation("notelists");
  const listId = params.listId ?? "";
  const list = useList(listId);
  useDeckColumnTitle(list.data?.name);
  if (list.isError || list.data === null)
    return (
      <EmptyState
        emoji="🫥"
        title={
          list.isError ? errorMessage(list.error, { namespace: "notelists" }) : t("list.notFound")
        }
      />
    );
  return (
    <TimelineColumn
      columnId={columnId}
      source={{ kind: "list", listId }}
      empty={
        <EmptyState emoji="📭" title={t("list.emptyTimeline")} body={t("list.emptyTimelineBody")} />
      }
    />
  );
}

export function AntennaColumn({ params, columnId }: ColumnProps) {
  const { t } = useTranslation("notelists");
  const antennaId = params.antennaId ?? "";
  const antenna = useAntenna(antennaId);
  useDeckColumnTitle(antenna.data?.name);
  if (antenna.isError || antenna.data === null)
    return <EmptyState emoji="🫥" title={t("antennas.notFound")} />;
  return (
    <TimelineColumn
      columnId={columnId}
      source={{ kind: "antenna", antennaId }}
      live
      empty={
        <EmptyState
          emoji="📡"
          title={t("antennas.emptyTimeline")}
          body={t("antennas.emptyTimelineBody")}
        />
      }
    />
  );
}

interface PickerProps {
  onPick(params: DeckParams, title: string): void;
}

/** A hashtag typed in, or one of those trending now. */
export function HashtagPicker({ onPick }: PickerProps) {
  const { t } = useTranslation("deck");
  const trending = useTrendingHashtags();
  const [text, setText] = useState("");
  const tag = normalizeHashtag(text);
  const pick = (chosen: string) => onPick({ tag: chosen }, `#${chosen}`);
  return (
    <div className="flex flex-col gap-4">
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (tag) pick(tag);
        }}
      >
        <TextField
          label={t("pick.hashtag")}
          placeholder={t("pick.hashtagPlaceholder")}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="flex-1"
          autoFocus
        />
        <Button type="submit" disabled={!tag}>
          {t("pick.add")}
        </Button>
      </form>
      {(trending.data?.hashtags.length ?? 0) > 0 && (
        <div>
          <p className="px-1 pb-2 text-xs font-black text-ink-faint">{t("pick.trending")}</p>
          <div className="flex flex-wrap gap-1.5">
            {trending.data?.hashtags.flatMap((entry) =>
              entry.hashtag ? (
                <button
                  key={entry.hashtag.tag}
                  type="button"
                  onClick={() => pick(entry.hashtag?.tag ?? "")}
                  className="rounded-full border-2 border-line bg-surface px-3 py-1 text-sm font-black hover:border-ink-faint"
                >
                  #{entry.hashtag.tag}
                </button>
              ) : (
                []
              ),
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** One of the viewer's lists, or one they follow. */
export function ListPicker({ onPick }: PickerProps) {
  const { t } = useTranslation("deck");
  const mine = useLists();
  const followed = useFollowedLists();
  if (mine.isPending || followed.isPending) return <RowsSkeleton />;
  const lists = [
    ...(mine.data ?? []),
    ...(followed.data?.pages.flatMap((page) => page.lists) ?? []),
  ].filter((list, index, all) => all.findIndex((other) => other.id === list.id) === index);
  if (lists.length === 0)
    return <EmptyState emoji="📋" title={t("pick.noLists")} body={t("pick.noListsBody")} />;
  return (
    <div className="flex flex-col gap-0.5">
      {lists.map((list) => (
        <ListRow
          key={list.id}
          leading={<PickIcon icon={<ListChecks className="size-[18px]" />} tint="bg-sky" />}
          title={list.name}
          subtitle={t("pick.members", { count: list.memberCount })}
          onClick={() => onPick({ listId: list.id }, list.name)}
        />
      ))}
    </div>
  );
}

/** One of the viewer's antennas. */
export function AntennaPicker({ onPick }: PickerProps) {
  const { t } = useTranslation("deck");
  const antennas = useAntennas();
  if (antennas.isPending) return <RowsSkeleton />;
  if (!antennas.data?.length)
    return <EmptyState emoji="📡" title={t("pick.noAntennas")} body={t("pick.noAntennasBody")} />;
  return (
    <div className="flex flex-col gap-0.5">
      {antennas.data.map((antenna) => (
        <ListRow
          key={antenna.id}
          leading={<PickIcon icon={<Radio className="size-[18px]" />} tint="bg-lime" />}
          title={antenna.name}
          onClick={() => onPick({ antennaId: antenna.id }, antenna.name)}
        />
      ))}
    </div>
  );
}

function PickIcon({ icon, tint }: { icon: ReactNode; tint: string }) {
  return (
    <span
      className={`grid size-9 shrink-0 place-items-center rounded-xl border-2 border-ink text-[#17122b] ${tint}`}
    >
      {icon}
    </span>
  );
}

function RowsSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-busy>
      {[0, 1, 2].map((index) => (
        <Skeleton key={index} className="h-12" />
      ))}
    </div>
  );
}
