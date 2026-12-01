import { plans } from "@tokuly/api";
import { countdownParts, formatDay, todayYmd } from "@tokuly/core/plans";
import { router } from "expo-router";
import { Pin, Repeat, Users } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { useMe } from "#/features/session/store";
import { sticker, useTheme } from "#/lib/theme";
import { usePlanZone } from "../data";
import { countdownLook } from "./tint";

/** A countdown as a sticker: the emoji, the name, and how many days are left. */
export function CountdownCard({ countdown }: { countdown: plans.Countdown }) {
  const { t, i18n } = useTranslation("plans");
  const { colors } = useTheme();
  const zone = usePlanZone();
  const mine = countdown.owner?.id === useMe()?.user?.id;
  const { fill, ink } = countdownLook(countdown.id, countdown.daysLeft < 0, colors["ink-soft"]);
  const parts = countdownParts(i18n, countdown.daysLeft);
  return (
    <Pressable
      testID={`countdown-card-${countdown.id}`}
      accessibilityRole="button"
      onPress={() => router.push(`/plans/countdowns/${countdown.id}`)}
      className={`min-h-40 flex-1 rounded-card p-4 ${fill}`}
      style={sticker(colors)}
    >
      <View className="flex-row items-start justify-between gap-2">
        <Text className="text-3xl leading-10">{countdown.emoji || "⏳"}</Text>
        <View className="flex-row items-center gap-1.5 opacity-80">
          {countdown.repeatsYearly && (
            <Repeat size={16} color={ink} accessibilityLabel={t("countdown.yearly")} />
          )}
          {mine && countdown.sharing === plans.CountdownSharing.PROFILE && (
            <Pin size={16} color={ink} accessibilityLabel={t("countdown.pinned")} />
          )}
          {mine && countdown.sharing === plans.CountdownSharing.CHOSEN && (
            <Users size={16} color={ink} accessibilityLabel={t("countdown.shared")} />
          )}
          {!mine && <Avatar user={countdown.owner} size="xs" />}
        </View>
      </View>
      <Text numberOfLines={2} className="mt-1 font-black" style={{ color: ink }}>
        {countdown.title}
      </Text>
      <View className="mt-auto pt-2">
        <View className="flex-row items-baseline gap-1">
          {parts.lead ? (
            <Text className="text-sm font-black" style={{ color: ink }}>
              {parts.lead}
            </Text>
          ) : null}
          <Text className="text-4xl font-black" style={{ color: ink }}>
            {parts.number}
          </Text>
          {parts.unit ? (
            <Text className="text-sm font-black" style={{ color: ink }}>
              {parts.unit}
            </Text>
          ) : null}
        </View>
        <Text className="text-xs font-bold opacity-75" style={{ color: ink }}>
          {formatDay(countdown.nextDate || countdown.date, i18n.language, todayYmd(zone))}
        </Text>
      </View>
    </Pressable>
  );
}
