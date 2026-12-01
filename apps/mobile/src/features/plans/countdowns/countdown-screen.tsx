import { useMutation, useQueryClient } from "@tanstack/react-query";
import { plans } from "@tokuly/api";
import { countdownParts, formatDay, nameOf, planKeys, todayYmd } from "@tokuly/core/plans";
import { profileKeys } from "@tokuly/core/profile";
import { router } from "expo-router";
import { Pencil, Pin, PinOff, Repeat, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { EmptyState, Page, Spinner } from "#/components/page";
import { useMe } from "#/features/session/store";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { asCountdownViewer, showPlanError } from "../actions";
import { useCountdown, usePlanZone } from "../data";
import { CountdownSheet } from "./countdown-sheet";
import { countdownLook } from "./tint";

/** `/plans/countdowns/<id>`: one countdown, big; its owner pins, changes or deletes it. */
export function CountdownScreen({ countdownId }: { countdownId: string }) {
  const { t } = useTranslation("plans");
  const { data: countdown, isPending, isError } = useCountdown(countdownId);
  if (isPending) return <Spinner />;
  if (isError || !countdown) {
    return (
      <Page testID="countdown-missing">
        <EmptyState
          emoji="⌛"
          title={t("countdown.notFound")}
          body={t("countdown.notFoundBody")}
          action={<Button onPress={() => router.replace("/plans")}>{t("plan.backToPlans")}</Button>}
        />
      </Page>
    );
  }
  return <LoadedCountdown countdown={countdown} />;
}

function LoadedCountdown({ countdown }: { countdown: plans.Countdown }) {
  const { t, i18n } = useTranslation(["plans", "common"]);
  const { colors } = useTheme();
  const zone = usePlanZone();
  const queryClient = useQueryClient();
  const mine = countdown.owner?.id === useMe()?.user?.id;
  const [editing, setEditing] = useState(false);
  const pinned = countdown.sharing === plans.CountdownSharing.PROFILE;
  const passed = countdown.daysLeft < 0;
  const { fill, ink } = countdownLook(countdown.id, passed, colors["ink-soft"]);
  const parts = countdownParts(i18n, countdown.daysLeft);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: planKeys.countdowns });
    void queryClient.invalidateQueries({ queryKey: planKeys.calendars });
    void queryClient.invalidateQueries({ queryKey: profileKeys.profiles });
  };
  const pin = useMutation({
    // Unpinning goes back to private: who it was shared with before is not remembered.
    mutationFn: (pin: boolean) =>
      asCountdownViewer((service) =>
        service.updateCountdown({
          countdownId: countdown.id,
          sharing: pin ? plans.CountdownSharing.PROFILE : plans.CountdownSharing.PRIVATE,
          sharedWithIds: [],
        }),
      ),
    onSuccess: (response) => {
      if (!response) return;
      queryClient.setQueryData(planKeys.countdown(countdown.id), response.countdown ?? null);
      refresh();
    },
    onError: showPlanError,
  });
  const remove = useMutation({
    mutationFn: () =>
      asCountdownViewer((service) => service.deleteCountdown({ countdownId: countdown.id })),
    onSuccess: (response) => {
      if (!response) return;
      queryClient.removeQueries({ queryKey: planKeys.countdown(countdown.id) });
      refresh();
      if (router.canGoBack()) router.back();
      else router.replace("/plans");
    },
    onError: showPlanError,
  });

  return (
    <Page testID="countdown-screen">
      <View
        testID="countdown-hero"
        className={`items-center rounded-[32px] px-6 py-10 ${fill}`}
        style={sticker(colors)}
      >
        <Text className="text-7xl leading-[84px]">{countdown.emoji || "⏳"}</Text>
        <Text className="mt-4 text-center text-2xl font-black" style={{ color: ink }}>
          {countdown.title}
        </Text>
        <View className="mt-4 flex-row items-baseline gap-2">
          {parts.lead ? (
            <Text className="text-xl font-black" style={{ color: ink }}>
              {parts.lead}
            </Text>
          ) : null}
          <Text
            testID="countdown-number"
            className={`font-black ${countdown.daysLeft === 0 ? "text-6xl" : "text-8xl"}`}
            style={{ color: ink }}
          >
            {parts.number}
          </Text>
          {parts.unit ? (
            <Text className="text-xl font-black" style={{ color: ink }}>
              {parts.unit}
            </Text>
          ) : null}
        </View>
        <View className="mt-4 flex-row items-center gap-1.5 opacity-80">
          <Text className="font-bold" style={{ color: ink }}>
            {formatDay(countdown.nextDate || countdown.date, i18n.language, todayYmd(zone))}
          </Text>
          {countdown.repeatsYearly && (
            <>
              <Repeat size={16} color={ink} />
              <Text className="font-bold" style={{ color: ink }}>
                {t("plans:countdown.yearly")}
              </Text>
            </>
          )}
        </View>
      </View>

      {mine ? (
        <View className="gap-2.5">
          <Button
            testID="countdown-pin"
            variant={pinned ? "secondary" : "lime"}
            block
            icon={
              pinned ? (
                <PinOff size={18} color={colors.ink} />
              ) : (
                <Pin size={18} color={INK_ON_BRIGHT} />
              )
            }
            loading={pin.isPending}
            disabled={passed}
            onPress={() => pin.mutate(!pinned)}
          >
            {pinned ? t("plans:countdown.unpin") : t("plans:countdown.pin")}
          </Button>
          <View className="flex-row gap-2.5">
            <View className="flex-1">
              <Button
                testID="countdown-edit"
                variant="secondary"
                block
                icon={<Pencil size={18} color={colors.ink} />}
                onPress={() => setEditing(true)}
              >
                {t("plans:countdown.edit")}
              </Button>
            </View>
            <View className="flex-1">
              <Button
                testID="countdown-delete"
                variant="secondary"
                block
                icon={<Trash2 size={18} color={colors.danger} />}
                loading={remove.isPending}
                onPress={() =>
                  Alert.alert(t("plans:countdown.deleteTitle"), t("plans:countdown.deleteBody"), [
                    { text: t("common:actions.cancel"), style: "cancel" },
                    {
                      text: t("plans:countdown.delete"),
                      style: "destructive",
                      onPress: () => remove.mutate(),
                    },
                  ])
                }
              >
                {t("plans:countdown.delete")}
              </Button>
            </View>
          </View>
        </View>
      ) : (
        <View className="flex-row items-center justify-center gap-2">
          <Avatar user={countdown.owner} size="xs" />
          <Text className="text-sm font-bold text-ink-soft">
            {t("plans:countdown.sharedBy", { name: nameOf(countdown.owner) })}
          </Text>
        </View>
      )}

      {editing && <CountdownSheet countdown={countdown} onClose={() => setEditing(false)} />}
    </Page>
  );
}
