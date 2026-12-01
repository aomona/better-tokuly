import { useQueryClient } from "@tanstack/react-query";
import { chat, common } from "@tokuly/api";
import { applyChatEvent, participantState, resynchronize } from "@tokuly/core/chat";
import { useEffect } from "react";
import { useMe } from "#/features/session/store";
import { realtime } from "#/lib/realtime";
import { endIncomingCall } from "#/platform/call-screen";
import { platform } from "#/platform/device";
import { useAfterFirstScreen } from "#/seams/background";
import { callEnded } from "./calls/session";
import { callClient, chatSync, useConversationList } from "./data";
import { useLive } from "./live";
import { clearOutbox, settle } from "./outbox";

/** What an event says that no query holds: typing, read cursors, calls, the message this phone was sending. */
function noteLive(event: chat.ChatEvent["event"], myId: string): void {
  const live = useLive.getState();
  switch (event.case) {
    case "messageCreated": {
      const message = event.value.message;
      if (message?.clientId && message.sender?.id === myId)
        settle(message.conversationId, message.clientId);
      break;
    }
    case "readReceipt":
      live.moveCursor(event.value.conversationId, event.value.userId, event.value.readSeq);
      break;
    case "typing":
      live.setTyping(event.value.conversationId, event.value.userId, event.value.typing);
      break;
    case "call": {
      const call = event.value.call;
      if (!call) break;
      live.setCall(call);
      if (call.state === chat.CallState.ENDED) {
        callEnded(call.id);
      }
      if (
        platform === common.Platform.IOS &&
        (call.state === chat.CallState.ENDED ||
          participantState(call, myId) !== chat.CallParticipantState.RINGING)
      )
        endIncomingCall(call.id);
      break;
    }
    default:
      break;
  }
}

/**
 * Chat, for as long as an account is signed in, whatever screen is open:
 * every realtime chat event goes into the cache (lists, open conversations,
 * the unread badge), and a new connection catches up on what it missed.
 * The account leaving takes its outbox and live state with it.
 */
export function useChatSync(): void {
  const queryClient = useQueryClient();
  const myId = useMe()?.user?.id ?? "";
  // Loaded ahead of the chat tab (it opens without a spinner), once the first screen is up.
  const inbox = useConversationList("inbox", { enabled: useAfterFirstScreen() });
  useEffect(() => {
    if (!myId) return;
    const client = realtime();
    const off = client.onFrame((frame) => {
      if (frame.topic) return;
      if (frame.body.case === "welcome") resynchronize(queryClient, chatSync);
      else if (frame.body.case === "chat") {
        const event = frame.body.value.event;
        noteLive(event, myId);
        applyChatEvent(
          queryClient,
          event,
          // One screen at a time on a phone: at most one conversation is being read.
          { myId, readingIds: [useLive.getState().readingId].filter((id) => id !== null) },
          chatSync,
        );
      }
    });
    client.start();
    return () => {
      off();
      chatSync.totals.dispose();
      clearOutbox();
      useLive.getState().reset();
    };
  }, [queryClient, myId]);

  // A call that was already ringing or running when the app connected was announced before it
  // listened: ask for it.
  const withCall = (inbox.data?.pages ?? [])
    .flatMap((page) => page.conversations)
    .map((conversation) => conversation.activeCallId)
    .filter(Boolean)
    .join(",");
  useEffect(() => {
    for (const callId of withCall ? withCall.split(",") : []) {
      if (useLive.getState().calls[callId]) continue;
      void callClient()
        .getCall({ callId })
        .then((response) => response.call && useLive.getState().setCall(response.call))
        .catch(() => {});
    }
  }, [withCall]);
}
