import { useQuery } from "@tanstack/react-query";
import { chat } from "@tokuly/api";
import * as dev from "@tokuly/api/gen/tokuly/dev/v1/dev_pb.js";
import { miniAppKeys, miniAppQueries } from "@tokuly/core/miniapps";
import { api } from "#/lib/api";
import i18n from "#/lib/i18n";

export { dev };

export const miniAppClient = () => api().service(dev.MiniAppService);
export const messageClient = () => api().service(chat.MessageService);
const conversationClient = () => api().service(chat.ConversationService);

/** An approved mini app as the caller opens it, with what they granted it. */
export function useMiniApp(appId: string) {
  return useQuery({ ...miniAppQueries.app(miniAppClient, appId), enabled: Boolean(appId) });
}

/**
 * The conversation a mini app was opened from, as far as the caller may see
 * it: where a card would go. Asked of the server, not the chat cache: one
 * the person cannot see is no conversation at all. Never retried.
 */
export function useShareTarget(conversationId: string) {
  return useQuery({
    queryKey: [...miniAppKeys.all, "conversation", conversationId],
    queryFn: async () =>
      (await conversationClient().getConversation({ conversationId })).conversation ?? null,
    enabled: Boolean(conversationId),
    retry: false,
  });
}

/** Of the friends listed, those who cannot be handed to a mini app (minors). */
export function useUnshareable(userIds: string[], enabled: boolean) {
  return useQuery({
    queryKey: [...miniAppKeys.all, "unshareable", userIds],
    queryFn: async () =>
      new Set((await miniAppClient().checkMiniAppFriends({ userIds })).unshareableUserIds),
    enabled: enabled && userIds.length > 0,
    staleTime: 60_000,
  });
}

/** A text the server sends in both languages, in the one the app is showing. */
export function localized(text: { ja: string; en: string } | undefined): string {
  if (!text) return "";
  return i18n.language.startsWith("ja") ? text.ja || text.en : text.en || text.ja;
}
