import { useQueryClient } from "@tanstack/react-query";
import { type chat, toMillis } from "@tokuly/api";
import { isGroup } from "@tokuly/core/chat";
import { Phone, PhoneOff, Video } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, Vibration, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Avatar } from "#/components/avatar";
import { useTheme } from "#/lib/theme";
import { useConversation } from "../data";
import { displayName, titleOf } from "../text";
import { declineCall, joinCall } from "./session";

/** Vibrate, pause, again: while a call rings. */
const RING = [0, 800, 800];

/** The banner that rings for an incoming call: who calls, decline, accept. */
export function IncomingCall({ call, myId }: { call: chat.Call; myId: string }) {
  const { t } = useTranslation("chat");
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const conversation = useConversation(call.conversationId).data;
  const [answered, setAnswered] = useState(false);
  // Should the "stopped ringing" event get lost, the ringing still ends on time.
  const [expired, setExpired] = useState(false);
  const ringUntil = toMillis(call.ringExpiresAt);
  useEffect(() => {
    if (!ringUntil) return;
    const timer = setTimeout(() => setExpired(true), Math.max(0, ringUntil - Date.now()));
    return () => clearTimeout(timer);
  }, [ringUntil]);

  const showing = !answered && !expired;
  useEffect(() => {
    if (!showing) return;
    Vibration.vibrate(RING, true);
    return () => Vibration.cancel();
  }, [showing]);
  if (!showing) return null;

  const caller = call.startedBy;
  const group = conversation && isGroup(conversation);
  return (
    <View
      testID="incoming-call"
      accessibilityRole="alert"
      accessibilityLabel={t("call.incoming.label", { name: displayName(caller) })}
      className="absolute inset-x-3 flex-row items-center gap-3 rounded-[28px] bg-surface p-3"
      style={{ top: insets.top + 8, zIndex: 60, elevation: 12 }}
    >
      <Avatar user={caller} size="md" />
      <View className="flex-1">
        <Text numberOfLines={1} className="text-base font-black text-ink">
          {displayName(caller)}
        </Text>
        <Text numberOfLines={1} className="text-sm font-bold text-ink-soft">
          {group
            ? t(call.video ? "call.incoming.groupVideo" : "call.incoming.groupVoice", {
                group: titleOf(conversation, myId),
              })
            : t(call.video ? "call.incoming.video" : "call.incoming.voice")}
        </Text>
      </View>
      <Pressable
        testID="call-decline"
        accessibilityRole="button"
        accessibilityLabel={t("call.decline")}
        onPress={() => {
          setAnswered(true);
          void declineCall(call.id);
        }}
        className="size-12 items-center justify-center rounded-full bg-danger"
      >
        <PhoneOff size={22} color={colors["on-brand"]} />
      </Pressable>
      <Pressable
        testID="call-accept"
        accessibilityRole="button"
        accessibilityLabel={t("call.accept")}
        onPress={() => {
          setAnswered(true);
          void joinCall(queryClient, call);
        }}
        className="size-12 items-center justify-center rounded-full bg-success"
      >
        {call.video ? (
          <Video size={22} color={colors["on-brand"]} />
        ) : (
          <Phone size={22} color={colors["on-brand"]} />
        )}
      </Pressable>
    </View>
  );
}
