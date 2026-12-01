import { useMutation, useQueryClient } from "@tanstack/react-query";
import { plans } from "@tokuly/api";
import {
  anniversaryEmoji,
  anniversaryTitle,
  inDaysText,
  nameOf,
  planKeys,
} from "@tokuly/core/plans";
import { localized } from "@tokuly/core/quest";
import { formatterLocale } from "@tokuly/i18n/language";
import { router } from "expo-router";
import { ChevronRight, Plus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { SwitchRow } from "#/components/form-rows";
import { Spinner } from "#/components/page";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { asCountdownViewer, showPlanError } from "../actions";
import { useAnniversaries, useBirthdays, usePlansSettings } from "../data";
import { StartCounterSheet } from "./start-counter-sheet";

/** "何日目？": the "days since" counters with friends and a partner, waiting invitations first among them, and the way to a new one. */
export function CountersSection() {
  const { t } = useTranslation("plans");
  const { colors } = useTheme();
  const anniversaries = useAnniversaries();
  const [starting, setStarting] = useState(false);
  return (
    <View testID="counters" className="gap-2">
      <View className="flex-row items-center justify-between px-1">
        <Text className="text-base font-black text-ink">{t("anniv.listTitle")}</Text>
        <Button
          testID="counters-new"
          variant="secondary"
          size="sm"
          icon={<Plus size={16} color={colors.ink} />}
          onPress={() => setStarting(true)}
        >
          {t("anniv.add")}
        </Button>
      </View>
      {anniversaries.isPending ? (
        <Spinner />
      ) : anniversaries.data?.length ? (
        anniversaries.data.map((anniversary) => (
          <AnniversaryCard key={anniversary.id} anniversary={anniversary} />
        ))
      ) : (
        <Text className="rounded-card border-2 border-dashed border-line px-4 py-6 text-center text-sm font-bold text-ink-soft">
          {t("anniv.empty")}
        </Text>
      )}
      {starting && <StartCounterSheet onClose={() => setStarting(false)} />}
    </View>
  );
}

/** A counter of two people as a sticker: the partner's face, the name, the count and the next milestone; or an invitation still waiting. */
function AnniversaryCard({ anniversary }: { anniversary: plans.Anniversary }) {
  const { t, i18n } = useTranslation("plans");
  const { colors } = useTheme();
  const pending = anniversary.status === plans.AnniversaryStatus.PENDING;
  const couple = anniversary.kind === plans.AnniversaryKind.COUPLE;
  const next = anniversary.upcoming[0];
  const fill = pending ? "bg-surface" : couple ? "bg-pink" : "bg-sky";
  const ink = pending ? colors.ink : couple ? "#ffffff" : INK_ON_BRIGHT;
  return (
    <Pressable
      testID={`anniversary-card-${anniversary.id}`}
      accessibilityRole="button"
      onPress={() => router.push(`/plans/anniversaries/${anniversary.id}`)}
      className={`flex-row items-center gap-3 rounded-card p-4 ${fill}`}
      style={sticker(colors)}
    >
      <View>
        <Avatar user={anniversary.partner} size="lg" outlined />
        <Text className="absolute -right-1.5 -bottom-1.5 text-2xl">
          {anniversaryEmoji(anniversary)}
        </Text>
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="font-black" style={{ color: ink }}>
          {t("anniv.with", { name: nameOf(anniversary.partner) })}
        </Text>
        <Text numberOfLines={1} className="text-sm font-bold opacity-80" style={{ color: ink }}>
          {anniversaryTitle(i18n, anniversary)}
        </Text>
        {pending ? (
          <Text className="mt-1 text-sm font-black" style={{ color: ink }}>
            {anniversary.invitedByMe ? t("anniv.waiting") : t("anniv.invitedYou")}
          </Text>
        ) : next ? (
          <Text
            numberOfLines={1}
            className="mt-1 text-xs font-bold opacity-80"
            style={{ color: ink }}
          >
            {next.daysLeft === 0
              ? localized(next.label, i18n.language)
              : `${localized(next.label, i18n.language)} · ${inDaysText(i18n, next.daysLeft)}`}
          </Text>
        ) : null}
      </View>
      {!pending && (
        <View className="flex-row items-baseline gap-1">
          <Text className="text-4xl font-black" style={{ color: ink }}>
            {anniversary.days}
          </Text>
          <Text className="text-sm font-black" style={{ color: ink }}>
            {anniversary.countStartDay ? t("anniv.dayNth") : t("anniv.daysUnit")}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/**
 * Friends' birthdays (only of those who share theirs; month and day), next
 * first, and the viewer's own choice to share theirs.
 */
export function BirthdaysSection() {
  const { t, i18n } = useTranslation("plans");
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const birthdays = useBirthdays();
  const settings = usePlansSettings();
  const share = useMutation({
    mutationFn: (shareBirthday: boolean) =>
      asCountdownViewer((service) => service.updatePlansSettings({ shareBirthday })),
    onMutate: (shareBirthday) =>
      queryClient.setQueryData(
        planKeys.settings,
        (current: plans.PlansSettings | null | undefined) =>
          current ? { ...current, shareBirthday } : current,
      ),
    onError: (error) => {
      showPlanError(error);
      void queryClient.invalidateQueries({ queryKey: planKeys.settings });
    },
  });
  const dayText = (month: number, day: number) =>
    new Intl.DateTimeFormat(formatterLocale(i18n.language, Intl.DateTimeFormat), {
      month: "long",
      day: "numeric",
    }).format(new Date(2024, month - 1, day));
  return (
    <View testID="birthdays" className="gap-2">
      <Text className="px-1 text-base font-black text-ink">{t("birthday.title")}</Text>
      <View className="rounded-card bg-surface p-1.5">
        {birthdays.isPending ? (
          <Spinner />
        ) : birthdays.data?.length ? (
          birthdays.data.map((birthday) => (
            <Pressable
              key={birthday.user?.id}
              testID={`birthday-${birthday.user?.handle}`}
              accessibilityRole="button"
              onPress={() => birthday.user && router.push(`/u/${birthday.user.handle}`)}
              className="flex-row items-center gap-3 rounded-2xl px-3 py-2.5 active:bg-surface-2"
            >
              <Avatar user={birthday.user} size="sm" />
              <View className="flex-1">
                <Text numberOfLines={1} className="font-bold text-ink">
                  {nameOf(birthday.user)}
                </Text>
                <Text className="text-sm text-ink-soft">
                  🎂 {dayText(birthday.month, birthday.day)}
                </Text>
              </View>
              {birthday.daysLeft === 0 ? (
                <Text
                  className="rounded-full bg-lime px-3 py-1 text-sm font-black"
                  style={{ color: INK_ON_BRIGHT }}
                >
                  {t("birthday.today")}
                </Text>
              ) : (
                <Text className="text-sm font-bold text-ink-soft">
                  {inDaysText(i18n, birthday.daysLeft)}
                </Text>
              )}
              <ChevronRight size={16} color={colors["ink-faint"]} />
            </Pressable>
          ))
        ) : (
          <Text className="px-3 py-4 text-sm font-bold text-ink-soft">{t("birthday.empty")}</Text>
        )}
        <View className="mt-1 border-t-2 border-line">
          <SwitchRow
            testID="birthday-share"
            label={t("birthday.share")}
            hint={t("birthday.shareHint")}
            value={settings.data?.shareBirthday ?? false}
            disabled={settings.isPending}
            onChange={(checked) => share.mutate(checked)}
          />
        </View>
      </View>
    </View>
  );
}
