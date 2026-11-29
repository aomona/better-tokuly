import { useQuery } from "@tanstack/react-query";
import { chat } from "@tokuly/api";
import * as dev from "@tokuly/api/gen/tokuly/dev/v1/dev_pb.js";
import { miniAppQueries } from "@tokuly/core/miniapps";
import { api } from "#/lib/api";
import i18n from "#/lib/i18n";

export { dev };

export const NS = "miniapps";

export const miniAppClient = () => api().service(dev.MiniAppService);
export const reviewClient = () => api().service(dev.MiniAppReviewService);
export const messageClient = () => api().service(chat.MessageService);
export const conversationClient = () => api().service(chat.ConversationService);

/**
 * The conversation a mini app was opened from, as far as the caller may see
 * it: where a card would go. Never retried: one that is not there stays so.
 */
export function useConversation(conversationId: string) {
  return useQuery({
    queryKey: ["miniapps", "conversation", conversationId],
    queryFn: async () =>
      (await conversationClient().getConversation({ conversationId })).conversation,
    enabled: Boolean(conversationId),
    retry: false,
  });
}

/** What a conversation is called: a group's name, or the other people in it. */
export function conversationName(
  conversation: chat.Conversation | undefined,
  myId: string | undefined,
): string {
  if (!conversation) return "";
  if (conversation.name) return conversation.name;
  return conversation.members
    .filter((member) => member.id !== myId)
    .map((member) => member.displayName || member.handle)
    .join("、");
}

/** An approved mini app as the caller opens it, with what they granted it. */
export function useMiniApp(appId: string) {
  return useQuery({ ...miniAppQueries.app(miniAppClient, appId), enabled: Boolean(appId) });
}

/** A text the server sends in both languages, in the one the app is showing. */
export function localized(text: { ja: string; en: string } | undefined): string {
  if (!text) return "";
  return i18n.language.startsWith("ja") ? text.ja || text.en : text.en || text.ja;
}
