import { useMutation, useQueryClient } from "@tanstack/react-query";
import { plans } from "@tokuly/api";
import {
  anniversaryEmoji,
  anniversaryTitle,
  formatDay,
  inDaysText,
  milestoneEmoji,
  nameOf,
  planKeys,
  todayYmd,
} from "@tokuly/core/plans";
import { profileKeys } from "@tokuly/core/profile";
import { localized } from "@tokuly/core/quest";
import { router, Stack } from "expo-router";
import { Check, HeartCrack, X } from "lucide-react-native";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { SwitchRow } from "#/components/form-rows";
import { EmptyState, Page, Spinner } from "#/components/page";
import { TextField } from "#/components/text-field";
import { useMe } from "#/features/session/store";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { asCountdownViewer, showPlanError } from "../actions";
import { useAnniversaries, usePlanZone } from "../data";
import { DaySheet } from "../when-sheets";

/** Emoji for a counter in one tap. */
const EMOJI = ["🤝", "💞", "🌸", "🎉", "🍀", "⭐", "🔥", "🫶"];

/**
 * `/plans/anniversaries/<id>`: a "days since" counter of two people, its
 * coming milestones and its settings (either of the two changes them for
 * both) — or a couple invitation, to answer or to withdraw. Counters come
 * with their list: the API has no single read.
 */
export function AnniversaryScreen({ anniversaryId }: { anniversaryId: string }) {
  const { t } = useTranslation("plans");
  const anniversaries = useAnniversaries();
  const anniversary = anniversaries.data?.find((item) => item.id === anniversaryId);
  if (anniversaries.isPending) return <Spinner />;
  if (!anniversary) {
    return (
      <Page testID="anniversary-missing">
        <EmptyState
          emoji="🍂"
          title={t("anniv.notFound")}
          body={t("anniv.notFoundBody")}
          action={<Button onPress={() => router.replace("/plans")}>{t("plan.backToPlans")}</Button>}
        />
      </Page>
    );
  }
  return <LoadedAnniversary key={anniversary.id} anniversary={anniversary} />;
}

type Change = Partial<
  Pick<
    plans.UpdateAnniversaryRequest,
    "startDate" | "countStartDay" | "title" | "emoji" | "showOnProfile"
  >
>;

function LoadedAnniversary({ anniversary }: { anniversary: plans.Anniversary }) {
  const { t, i18n } = useTranslation(["plans", "common"]);
  const { colors } = useTheme();
  const zone = usePlanZone();
  const today = todayYmd(zone);
  const me = useMe();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState<string | null>(null);
  const [pickingDay, setPickingDay] = useState(false);
  // The start day picked so far: read when its picker closes, in the same tick as the pick on Android.
  const picked = useRef("");
  const couple = anniversary.kind === plans.AnniversaryKind.COUPLE;
  const pending = anniversary.status === plans.AnniversaryStatus.PENDING;
  const name = nameOf(anniversary.partner);
  const fill = pending ? "bg-surface" : couple ? "bg-pink" : "bg-sky";
  const ink = pending ? colors.ink : couple ? "#ffffff" : INK_ON_BRIGHT;

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: planKeys.anniversaries });
    void queryClient.invalidateQueries({ queryKey: planKeys.calendars });
    void queryClient.invalidateQueries({ queryKey: profileKeys.profiles });
  };
  const leave = () => (router.canGoBack() ? router.back() : router.replace("/plans"));
  const update = useMutation({
    mutationFn: (change: Change) =>
      asCountdownViewer((service) =>
        service.updateAnniversary({ anniversaryId: anniversary.id, ...change }),
      ),
    onSuccess: (response) => {
      const changed = response?.anniversary;
      if (!changed) return;
      queryClient.setQueryData<plans.Anniversary[]>(planKeys.anniversaries, (list) =>
        list?.map((item) => (item.id === changed.id ? changed : item)),
      );
      refresh();
      setTitle(null);
    },
    onError: showPlanError,
  });
  const respond = useMutation({
    mutationFn: (accept: boolean) =>
      asCountdownViewer((service) =>
        service.respondCoupleInvite({ anniversaryId: anniversary.id, accept }),
      ),
    onSuccess: (response, accept) => {
      if (!response) return;
      refresh();
      if (!accept) leave();
    },
    onError: showPlanError,
  });
  const end = useMutation({
    mutationFn: () =>
      asCountdownViewer((service) => service.endAnniversary({ anniversaryId: anniversary.id })),
    onSuccess: (response) => {
      if (!response) return;
      queryClient.setQueryData<plans.Anniversary[]>(planKeys.anniversaries, (list) =>
        list?.filter((item) => item.id !== anniversary.id),
      );
      refresh();
      leave();
    },
    onError: showPlanError,
  });
  const titleText = title ?? anniversary.title;

  return (
    <Page testID="anniversary-screen">
      <Stack.Screen options={{ title: anniversaryTitle(i18n, anniversary) }} />
      <View
        testID="anniversary-hero"
        className={`items-center rounded-[32px] px-6 py-9 ${fill}`}
        style={sticker(colors)}
      >
        <View className="flex-row items-center">
          <Avatar user={me?.user} size="lg" outlined />
          <Text className="z-10 -mx-2 text-4xl leading-[48px]">
            {anniversaryEmoji(anniversary)}
          </Text>
          <Avatar user={anniversary.partner} size="lg" outlined />
        </View>
        <Text className="mt-4 text-xl font-black" style={{ color: ink }}>
          {t("plans:anniv.with", { name })}
        </Text>
        {pending ? (
          <Text className="mt-3 text-center font-bold text-ink-soft">
            {anniversary.invitedByMe
              ? t("plans:anniv.waitingBody", { name })
              : t("plans:anniv.inviteBody", { name })}
          </Text>
        ) : (
          <>
            <View className="mt-3 flex-row items-baseline gap-2">
              <Text
                testID="anniversary-days"
                className="text-8xl font-black"
                style={{ color: ink }}
              >
                {anniversary.days}
              </Text>
              <Text className="text-xl font-black" style={{ color: ink }}>
                {anniversary.countStartDay ? t("plans:anniv.dayNth") : t("plans:anniv.daysUnit")}
              </Text>
            </View>
            <Text className="mt-3 font-bold opacity-80" style={{ color: ink }}>
              {t("plans:anniv.since", {
                date: formatDay(anniversary.startDate, i18n.language, today),
              })}
            </Text>
          </>
        )}
      </View>

      {pending ? (
        <View className="gap-2.5">
          {!anniversary.invitedByMe && (
            <Button
              testID="anniversary-accept"
              variant="lime"
              size="lg"
              block
              icon={<Check size={20} color={INK_ON_BRIGHT} />}
              loading={respond.isPending && respond.variables === true}
              onPress={() => respond.mutate(true)}
            >
              {t("plans:anniv.accept")}
            </Button>
          )}
          {anniversary.invitedByMe ? (
            <Button
              testID="anniversary-withdraw"
              variant="secondary"
              block
              icon={<X size={18} color={colors.ink} />}
              loading={end.isPending}
              onPress={() => end.mutate()}
            >
              {t("plans:anniv.withdraw")}
            </Button>
          ) : (
            <Button
              testID="anniversary-decline"
              variant="ghost"
              block
              loading={respond.isPending && respond.variables === false}
              onPress={() => respond.mutate(false)}
            >
              {t("plans:anniv.decline")}
            </Button>
          )}
        </View>
      ) : (
        <>
          {anniversary.upcoming.length > 0 && (
            <View className="gap-2">
              <Text className="px-1 text-base font-black text-ink">
                {t("plans:anniv.milestones")}
              </Text>
              <View className="rounded-card bg-surface p-1.5">
                {anniversary.upcoming.map((milestone) => (
                  <View
                    key={`${milestone.kind}-${milestone.number}`}
                    testID="milestone"
                    className="flex-row items-center gap-3 rounded-2xl px-3 py-2.5"
                  >
                    <Text className="text-2xl">{milestoneEmoji(milestone)}</Text>
                    <View className="flex-1">
                      <Text numberOfLines={1} className="font-black text-ink">
                        {localized(milestone.label, i18n.language)}
                      </Text>
                      <Text className="text-sm text-ink-soft">
                        {formatDay(milestone.date, i18n.language, today)}
                      </Text>
                    </View>
                    <Text
                      className={`rounded-full px-3 py-1 text-sm font-black ${milestone.daysLeft === 0 ? "bg-lime" : "bg-surface-2"}`}
                      style={{
                        color: milestone.daysLeft === 0 ? INK_ON_BRIGHT : colors["ink-soft"],
                      }}
                    >
                      {inDaysText(i18n, milestone.daysLeft)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View className="gap-2">
            <Text className="px-1 text-base font-black text-ink">{t("plans:anniv.settings")}</Text>
            <View className="gap-3 rounded-card bg-surface p-4">
              <View className="flex-row flex-wrap gap-2">
                {EMOJI.map((emoji) => {
                  const chosen = anniversaryEmoji(anniversary) === emoji;
                  return (
                    <Pressable
                      key={emoji}
                      accessibilityRole="radio"
                      accessibilityLabel={emoji}
                      accessibilityState={{ selected: chosen }}
                      onPress={() => update.mutate({ emoji })}
                      className={`size-11 items-center justify-center rounded-2xl ${chosen ? "bg-brand-soft" : "bg-surface-2"}`}
                      style={chosen ? sticker(colors, "sm") : undefined}
                    >
                      <Text className="text-2xl leading-8">{emoji}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <TextField
                testID="anniversary-title"
                label={t("plans:anniv.name")}
                placeholder={anniversaryTitle(i18n, { ...anniversary, title: "" })}
                value={titleText}
                maxLength={40}
                onChangeText={setTitle}
              />
              {title !== null && title.trim() !== anniversary.title && (
                <Button
                  testID="anniversary-title-save"
                  variant="secondary"
                  size="sm"
                  loading={update.isPending}
                  onPress={() => update.mutate({ title: title.trim() })}
                >
                  {t("plans:plan.save")}
                </Button>
              )}
              <View className="gap-1.5">
                <Text className="px-1 text-sm font-bold text-ink-soft">
                  {t("plans:anniv.startDate")}
                </Text>
                <Pressable
                  testID="anniversary-start-date"
                  accessibilityRole="button"
                  onPress={() => setPickingDay(true)}
                  className="min-h-12 justify-center rounded-2xl border-2 border-line bg-surface px-4"
                >
                  <Text className="text-base font-bold text-ink">
                    {formatDay(anniversary.startDate, i18n.language, today)}
                  </Text>
                </Pressable>
              </View>
              <View className="gap-1.5">
                <Text className="px-1 text-sm font-bold text-ink-soft">
                  {t("plans:anniv.countStyle")}
                </Text>
                <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
                  {([true, false] as const).map((nth) => {
                    const selected = anniversary.countStartDay === nth;
                    return (
                      <Pressable
                        key={String(nth)}
                        testID={`anniversary-count-${nth ? "nth" : "since"}`}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        onPress={() => !selected && update.mutate({ countStartDay: nth })}
                        className={`rounded-full px-3 py-2 ${selected ? "bg-brand" : "bg-surface-2"}`}
                      >
                        <Text
                          className={`text-sm font-black ${selected ? "text-on-brand" : "text-ink"}`}
                        >
                          {nth ? t("plans:anniv.countNth") : t("plans:anniv.countSince")}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
              {couple && (
                <SwitchRow
                  testID="anniversary-profile"
                  label={t("plans:anniv.showOnProfile")}
                  hint={
                    anniversary.showOnProfile && !anniversary.partnerShowsOnProfile
                      ? t("plans:anniv.showOnProfileWaiting", { name })
                      : t("plans:anniv.showOnProfileHint")
                  }
                  value={anniversary.showOnProfile}
                  disabled={update.isPending}
                  onChange={(showOnProfile) => update.mutate({ showOnProfile })}
                />
              )}
              <Text className="px-1 text-xs text-ink-faint">
                {t("plans:anniv.sharedHint", { name })}
              </Text>
            </View>
          </View>

          <Button
            testID="anniversary-end"
            variant="ghost"
            block
            icon={<HeartCrack size={18} color={colors.danger} />}
            onPress={() =>
              Alert.alert(t("plans:anniv.endTitle"), t("plans:anniv.endBody", { name }), [
                { text: t("common:actions.cancel"), style: "cancel" },
                { text: t("plans:anniv.end"), style: "destructive", onPress: () => end.mutate() },
              ])
            }
          >
            {t("plans:anniv.end")}
          </Button>
        </>
      )}

      <DaySheet
        visible={pickingDay}
        title={t("plans:anniv.startDate")}
        value={anniversary.startDate}
        today={today}
        minDay="1900-01-01"
        maxDay={today}
        zone={zone}
        confirmLabel={t("plans:picker.confirm")}
        // Sent once the picker closes: iOS reports every turn of the wheel.
        onChange={(day) => {
          picked.current = day;
        }}
        onClose={() => {
          setPickingDay(false);
          const day = picked.current;
          picked.current = "";
          if (day && day !== anniversary.startDate) update.mutate({ startDate: day });
        }}
      />
    </Page>
  );
}
