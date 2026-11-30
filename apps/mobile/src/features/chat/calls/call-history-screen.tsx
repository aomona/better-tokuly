import { FlashList } from "@shopify/flash-list";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { chat, toMillis } from "@tokuly/api";
import { chatKeys, missedBy, playTime, readConversation } from "@tokuly/core/chat";
import { compactAge } from "@tokuly/core/format";
import { router } from "expo-router";
import { Phone, PhoneIncoming, PhoneMissed, PhoneOutgoing, Video } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { EmptyState, Spinner } from "#/components/page";
import { Tabs } from "#/components/tabs";
import { useMe } from "#/features/session/store";
import i18n from "#/lib/i18n";
import { useTheme } from "#/lib/theme";
import { callClient, useCapabilities } from "../data";
import { displayName, titleOf } from "../text";
import { joinCall, startCall } from "./session";

type Filter = "all" | "missed";

/** The account's calls across all its conversations, newest first; "missed" keeps the unanswered. */
export function CallHistoryScreen() {
  const { t } = useTranslation("chat");
  const myId = useMe()?.user?.id ?? "";
  const [filter, setFilter] = useState<Filter>("all");
  const missedOnly = filter === "missed";
  const calls = useInfiniteQuery({
    queryKey: chatKeys.calls(missedOnly),
    queryFn: ({ pageParam }) =>
      callClient().listCalls({ missedOnly, page: { cursor: pageParam, limit: 30 } }),
    initialPageParam: "",
    getNextPageParam: (last) => last.page?.nextCursor || undefined,
  });
  const rows = calls.data?.pages.flatMap((page) => page.calls) ?? [];
  return (
    <View testID="call-history" className="flex-1 bg-bg">
      <View className="px-4 pt-3 pb-2">
        <Tabs<Filter>
          testID="call-history-tab"
          items={[
            { value: "all", label: t("calls.all") },
            { value: "missed", label: t("calls.missed") },
          ]}
          value={filter}
          onChange={setFilter}
        />
      </View>
      {calls.isPending ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <EmptyState
          emoji={missedOnly ? "🙌" : "📞"}
          title={missedOnly ? t("calls.emptyMissed") : t("calls.empty")}
          body={missedOnly ? undefined : t("calls.emptyBody")}
        />
      ) : (
        <FlashList
          data={rows}
          keyExtractor={(call) => call.id}
          onEndReached={() => calls.hasNextPage && void calls.fetchNextPage()}
          renderItem={({ item }) => <CallRow call={item} myId={myId} />}
        />
      )}
    </View>
  );
}

function CallRow({ call, myId }: { call: chat.Call; myId: string }) {
  const { t } = useTranslation("chat");
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const { callsEnabled } = useCapabilities();
  const outgoing = call.startedBy?.id === myId;
  const missed = missedBy(call, myId);
  const live = call.state !== chat.CallState.ENDED;
  const conversation = readConversation(queryClient, call.conversationId);
  // A group call is known by its group; a direct one by the other person.
  const others = call.participants.flatMap((participant) =>
    participant.user && participant.user.id !== myId ? [participant.user] : [],
  );
  const face = outgoing ? others[0] : call.startedBy;
  const name = conversation
    ? titleOf(conversation, myId)
    : others.length > 1
      ? others.map(displayName).join(t("people.separator"))
      : displayName(face);
  const Icon = missed ? PhoneMissed : outgoing ? PhoneOutgoing : PhoneIncoming;
  const outcome = live
    ? t("calls.live")
    : missed
      ? t("call.summary.missed")
      : call.durationSeconds > 0
        ? playTime(call.durationSeconds)
        : outgoing
          ? t(
              call.endReason === chat.CallEndReason.DECLINED
                ? "call.summary.declinedByThem"
                : call.endReason === chat.CallEndReason.CANCELLED
                  ? "call.summary.cancelled"
                  : "call.summary.noAnswer",
            )
          : t("call.summary.declined");
  const tint = missed ? colors.danger : colors["ink-soft"];
  return (
    <View testID="call-row" className="flex-row items-center gap-3 px-4 py-2.5">
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push(`/chat/${call.conversationId}`)}
        className="flex-1 flex-row items-center gap-3"
      >
        <Avatar user={face} />
        <View className="flex-1">
          <Text
            numberOfLines={1}
            className={`text-base font-black ${missed ? "text-danger" : "text-ink"}`}
          >
            {name}
          </Text>
          <View className="flex-row items-center gap-1.5">
            <Icon size={14} color={tint} />
            {call.video && <Video size={14} color={tint} />}
            <Text numberOfLines={1} className="shrink text-sm text-ink-soft">
              {outcome} · {compactAge(i18n, toMillis(call.startedAt))}
            </Text>
          </View>
        </View>
      </Pressable>
      {callsEnabled &&
        (live ? (
          <Button size="sm" onPress={() => void joinCall(queryClient, call)}>
            {t("call.join")}
          </Button>
        ) : (
          <Pressable
            testID="call-back"
            accessibilityRole="button"
            accessibilityLabel={t("call.callBack", { name })}
            onPress={() => void startCall(queryClient, call.conversationId, call.video)}
            className="p-2"
          >
            {call.video ? (
              <Video size={22} color={colors.ink} />
            ) : (
              <Phone size={22} color={colors.ink} />
            )}
          </Pressable>
        ))}
    </View>
  );
}
