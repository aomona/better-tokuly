import { LoadMore } from "#/components/ui/load-more";
import { EmptyState, ListRow, Skeleton } from "#/components/ui/page";
import { useTranslation } from "#/lib/use-translation";
import { type DeckParams, useDeckColumnTitle } from "#/seams/deck";
import { useMe } from "#/stores/session";
import { ConversationAvatar } from "./conversation-avatar";
import { ConversationScreen } from "./conversation-screen";
import { useConversation, useConversationList } from "./conversations";
import { titleOf } from "./people";

/** A conversation in a deck column: the same screen as on the chat page, named after it. */
export function ConversationColumn({ params }: { params: DeckParams }) {
  const conversationId = params.conversationId ?? "";
  const myId = useMe()?.user?.id ?? "";
  const conversation = useConversation(conversationId);
  useDeckColumnTitle(conversation.data ? titleOf(conversation.data, myId) : undefined);
  return <ConversationScreen conversationId={conversationId} />;
}

/** One of the viewer's conversations, most recent first. */
export function ConversationPicker({
  onPick,
}: {
  onPick(params: DeckParams, title: string): void;
}) {
  const { t } = useTranslation("deck");
  const myId = useMe()?.user?.id ?? "";
  const list = useConversationList("inbox");
  if (list.isPending)
    return (
      <div className="flex flex-col gap-2" aria-busy>
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-14" />
        ))}
      </div>
    );
  const conversations = list.data?.pages.flatMap((page) => page.conversations) ?? [];
  if (conversations.length === 0)
    return <EmptyState emoji="💬" title={t("pick.noChats")} body={t("pick.noChatsBody")} />;
  return (
    <div className="flex flex-col gap-0.5">
      {conversations.map((conversation) => {
        const title = titleOf(conversation, myId);
        return (
          <ListRow
            key={conversation.id}
            leading={<ConversationAvatar conversation={conversation} myId={myId} size="sm" />}
            title={title}
            onClick={() => onPick({ conversationId: conversation.id }, title)}
          />
        );
      })}
      <LoadMore query={list} />
    </div>
  );
}
