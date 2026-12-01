import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { common, plans } from "@tokuly/api";
import { formatDay, nameOf, planKeys, todayYmd } from "@tokuly/core/plans";
import { ChevronRight, X } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { Sheet } from "#/components/sheet";
import { FriendPicker } from "#/features/friends/friend-picker";
import { useTheme } from "#/lib/theme";
import { asCountdownViewer, showPlanError } from "../actions";
import { usePlanZone } from "../data";
import { DaySheet } from "../when-sheets";

type Kind = "friendship" | "couple";

/**
 * Starts a "days since" counter with a friend (it begins at once, for both),
 * or invites a friend to a couple counter (it begins once they say OK).
 * The first day is optional: the day the two became friends, or today.
 */
export function StartCounterSheet({ onClose }: { onClose(): void }) {
  const { t, i18n } = useTranslation(["plans", "mobile"]);
  const { colors } = useTheme();
  const zone = usePlanZone();
  const today = todayYmd(zone);
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<Kind>("friendship");
  const [friend, setFriend] = useState<common.UserSummary>();
  const [startDate, setStartDate] = useState("");
  const [picking, setPicking] = useState<"friend" | "date" | null>(null);

  const start = useMutation({
    mutationFn: () =>
      asCountdownViewer(
        async (service): Promise<{ anniversary?: plans.Anniversary }> =>
          kind === "couple"
            ? service.inviteCouple({ userId: friend?.id ?? "", startDate })
            : service.startFriendshipCounter({ userId: friend?.id ?? "", startDate }),
      ),
    onSuccess: (response) => {
      if (!response) return;
      void queryClient.invalidateQueries({ queryKey: planKeys.anniversaries });
      void queryClient.invalidateQueries({ queryKey: planKeys.calendars });
      onClose();
      if (kind === "couple") Alert.alert(t("plans:anniv.invited", { name: nameOf(friend) }));
    },
    onError: showPlanError,
  });

  return (
    <Sheet visible onClose={onClose} dismissible={!start.isPending} testID="counter-sheet">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-4 px-2 pb-2">
        <View className="gap-1">
          <Text className="text-lg font-black text-ink">{t("plans:anniv.newTitle")}</Text>
          <Text className="text-sm text-ink-soft">{t("plans:anniv.newLead")}</Text>
        </View>
        <View className="gap-2">
          <View accessibilityRole="radiogroup" className="flex-row gap-2">
            {(["friendship", "couple"] as const).map((choice) => {
              const selected = kind === choice;
              return (
                <Pressable
                  key={choice}
                  testID={`counter-kind-${choice}`}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => setKind(choice)}
                  className={`rounded-full px-4 py-2 ${selected ? "bg-brand" : "bg-surface-2"}`}
                >
                  <Text className={`text-sm font-black ${selected ? "text-on-brand" : "text-ink"}`}>
                    {choice === "couple" ? "💞 " : "🤝 "}
                    {t(`plans:anniv.${choice}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text className="px-1 text-sm text-ink-soft">
            {kind === "couple" ? t("plans:anniv.coupleHint") : t("plans:anniv.friendshipHint")}
          </Text>
        </View>
        <Pressable
          testID="counter-friend"
          accessibilityRole="button"
          onPress={() => setPicking("friend")}
          className="flex-row items-center gap-3 rounded-2xl border-2 border-line bg-surface px-3 py-2.5"
        >
          {friend ? (
            <Avatar user={friend} size="sm" />
          ) : (
            <View className="size-8 items-center justify-center rounded-[10px] border-2 border-dashed border-ink-faint">
              <Text className="text-ink-faint">?</Text>
            </View>
          )}
          <Text numberOfLines={1} className="flex-1 font-bold text-ink">
            {friend ? nameOf(friend) : t("plans:anniv.pickFriend")}
          </Text>
          <ChevronRight size={16} color={colors["ink-faint"]} />
        </Pressable>
        <View className="gap-1.5">
          <Text className="px-1 text-sm font-bold text-ink-soft">{t("plans:anniv.startDate")}</Text>
          <View className="flex-row items-center gap-2">
            <Pressable
              testID="counter-start-date"
              accessibilityRole="button"
              onPress={() => setPicking("date")}
              className="min-h-12 flex-1 justify-center rounded-2xl border-2 border-line bg-surface px-4"
            >
              <Text className={`text-base font-bold ${startDate ? "text-ink" : "text-ink-faint"}`}>
                {startDate ? formatDay(startDate, i18n.language, today) : t("mobile:plans.choose")}
              </Text>
            </Pressable>
            {startDate !== "" && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("mobile:plans.clearDay")}
                onPress={() => setStartDate("")}
                className="size-11 items-center justify-center rounded-full active:bg-surface-2"
              >
                <X size={18} color={colors["ink-soft"]} />
              </Pressable>
            )}
          </View>
          <Text className="px-1 text-xs text-ink-soft">
            {kind === "couple"
              ? t("plans:anniv.startHintCouple")
              : t("plans:anniv.startHintFriend")}
          </Text>
        </View>
        <Button
          testID="counter-start"
          size="lg"
          block
          loading={start.isPending}
          disabled={!friend}
          onPress={() => start.mutate()}
        >
          {kind === "couple" ? t("plans:anniv.sendInvite") : t("plans:anniv.start")}
        </Button>
      </ScrollView>
      <FriendPicker
        testID="counter-friend-picker"
        visible={picking === "friend"}
        title={t("plans:anniv.pickFriend")}
        initial={friend ? [friend] : []}
        single
        confirmLabel={t("plans:picker.confirm")}
        onConfirm={(users) => {
          setFriend(users[0]);
          setPicking(null);
        }}
        onClose={() => setPicking(null)}
      />
      <DaySheet
        visible={picking === "date"}
        title={t("plans:anniv.startDate")}
        value={startDate}
        today={today}
        minDay="1900-01-01"
        maxDay={today}
        zone={zone}
        confirmLabel={t("plans:picker.confirm")}
        // iOS reports every turn of the wheel; the picker closes on its own.
        onChange={setStartDate}
        onClose={() => setPicking(null)}
      />
    </Sheet>
  );
}
