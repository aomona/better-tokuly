import { community } from "@tokuly/api";
import { LoadMore } from "#/components/ui/load-more";
import { EmptyState, ListRow, Skeleton } from "#/components/ui/page";
import { EmojiText } from "#/features/emoji";
import { errorMessage } from "#/lib/errors";
import { useTranslation } from "#/lib/use-translation";
import { type DeckParams, useDeckColumnTitle } from "#/seams/deck";
import { NS, useCommunity, useMyCommunities, useThreads } from "./api";
import { CommunityIcon } from "./parts";
import { ThreadCard } from "./thread-card";

/** Every board of a community, newest thread first: the board's "new" order, from the same query. */
const NEWEST = {
  channelId: "",
  sort: community.ThreadSort.NEW,
  window: community.TopWindow.UNSPECIFIED,
  tag: "",
};

function Rows() {
  return (
    <div className="flex flex-col gap-2" aria-busy>
      {[0, 1, 2].map((index) => (
        <Skeleton key={index} className="h-24" />
      ))}
    </div>
  );
}

/** A community's threads in a deck column, named after the community. */
export function ThreadsColumn({ params }: { params: DeckParams }) {
  const { t } = useTranslation(NS);
  const { t: deck } = useTranslation("deck");
  const communityId = params.communityId ?? "";
  const found = useCommunity(communityId);
  const c = found.data;
  const threads = useThreads(communityId, NEWEST, Boolean(c));
  useDeckColumnTitle(c?.name);

  if (found.isError)
    return <EmptyState emoji="🫥" title={errorMessage(found.error, { namespace: NS })} />;
  if (c === null) return <EmptyState emoji="🫥" title={deck("pick.communityGone")} />;
  const list = [...(threads.pinned ?? []), ...(threads.threads ?? [])].filter(
    (thread, index, all) => all.findIndex((other) => other.id === thread.id) === index,
  );
  return (
    <div data-deck-scroll="" className="h-full overflow-y-auto p-2">
      {!c || threads.isPending ? (
        <Rows />
      ) : list.length === 0 ? (
        <EmptyState emoji="🦗" title={t("thread.empty")} />
      ) : (
        <div className="flex flex-col gap-2">
          {list.map((thread) => (
            <ThreadCard key={thread.id} thread={thread} handle={c.handle} />
          ))}
          <LoadMore query={threads} />
        </div>
      )}
    </div>
  );
}

/** One of the communities the viewer is in. */
export function CommunityPicker({ onPick }: { onPick(params: DeckParams, title: string): void }) {
  const { t: deck } = useTranslation("deck");
  const mine = useMyCommunities();
  if (mine.isPending) return <Rows />;
  const communities = mine.communities ?? [];
  if (communities.length === 0)
    return (
      <EmptyState
        emoji="🏕️"
        title={deck("pick.noCommunities")}
        body={deck("pick.noCommunitiesBody")}
      />
    );
  return (
    <div className="flex flex-col gap-0.5">
      {communities.map((each) => (
        <ListRow
          key={each.id}
          leading={<CommunityIcon community={each} size="sm" />}
          title={<EmojiText text={each.name} />}
          subtitle={`@${each.handle}`}
          onClick={() => onPick({ communityId: each.id }, each.name)}
        />
      ))}
      <LoadMore query={mine} />
    </div>
  );
}
