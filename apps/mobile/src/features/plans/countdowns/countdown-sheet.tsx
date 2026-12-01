import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type common, plans } from "@tokuly/api";
import { addDays, COUNTDOWN_PRESETS, formatDay, planKeys, todayYmd } from "@tokuly/core/plans";
import { profileKeys } from "@tokuly/core/profile";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Button } from "#/components/button";
import { SwitchRow } from "#/components/form-rows";
import { ErrorNote, Section } from "#/components/page";
import { Sheet } from "#/components/sheet";
import { TextField } from "#/components/text-field";
import { FriendPicker } from "#/features/friends/friend-picker";
import { sticker, useTheme } from "#/lib/theme";
import { asCountdownViewer, showPlanError } from "../actions";
import { usePlanZone } from "../data";
import { PLAN_EMOJI } from "../plan-form";
import { DaySheet } from "../when-sheets";

const SHARING = [
  { value: plans.CountdownSharing.PRIVATE, key: "private" },
  { value: plans.CountdownSharing.CHOSEN, key: "chosen" },
  { value: plans.CountdownSharing.PROFILE, key: "profile" },
] as const;

/** Every emoji offered in one tap: the presets' first, then the plans'. */
const EMOJI = [...new Set([...COUNTDOWN_PRESETS.map((preset) => preset.emoji), ...PLAN_EMOJI])];

/**
 * Makes a countdown, or changes `countdown`: what, which day, every year or
 * once, and who sees it (nobody, chosen friends, or the profile). Mounted
 * while open: the fields start from the countdown as it is now.
 */
export function CountdownSheet({
  countdown,
  initialDate,
  onClose,
  onSaved,
}: {
  countdown?: plans.Countdown;
  /** The day a new countdown starts with (a day tapped in the calendar). */
  initialDate?: string;
  onClose(): void;
  onSaved?(countdown: plans.Countdown): void;
}) {
  const { t, i18n } = useTranslation(["plans", "mobile"]);
  const { colors } = useTheme();
  const zone = usePlanZone();
  const today = todayYmd(zone);
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(countdown?.title ?? "");
  const [emoji, setEmoji] = useState(countdown?.emoji ?? "");
  const [date, setDate] = useState(countdown?.date ?? initialDate ?? "");
  const [yearly, setYearly] = useState(countdown?.repeatsYearly ?? false);
  const [sharing, setSharing] = useState(countdown?.sharing || plans.CountdownSharing.PRIVATE);
  const [sharedWith, setSharedWith] = useState<common.UserSummary[]>(countdown?.sharedWith ?? []);
  const [picking, setPicking] = useState<"date" | "friends" | null>(null);
  const needsPeople = sharing === plans.CountdownSharing.CHOSEN && sharedWith.length === 0;
  // A one-off day must lie ahead; a yearly one may be any day.
  const past = date !== "" && !yearly && date < today;

  const save = useMutation({
    mutationFn: () => {
      const fields = {
        title: title.trim(),
        emoji,
        date,
        repeatsYearly: yearly,
        sharing,
        sharedWithIds:
          sharing === plans.CountdownSharing.CHOSEN ? sharedWith.map((user) => user.id) : [],
      };
      return asCountdownViewer(
        async (service): Promise<{ countdown?: plans.Countdown }> =>
          countdown
            ? service.updateCountdown({ countdownId: countdown.id, ...fields })
            : service.createCountdown(fields),
      );
    },
    onSuccess: (response) => {
      const saved = response?.countdown;
      if (!saved) return;
      queryClient.setQueryData(planKeys.countdown(saved.id), saved);
      void queryClient.invalidateQueries({ queryKey: planKeys.countdowns });
      void queryClient.invalidateQueries({ queryKey: planKeys.calendars });
      // Pinned countdowns are drawn on the profile.
      void queryClient.invalidateQueries({ queryKey: profileKeys.profiles });
      onClose();
      onSaved?.(saved);
    },
    onError: showPlanError,
  });

  return (
    <Sheet visible onClose={onClose} dismissible={!save.isPending} testID="countdown-sheet">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-4 px-2 pb-2">
        <Text className="text-lg font-black text-ink">
          {countdown ? t("plans:countdown.editTitle") : t("plans:countdown.newTitle")}
        </Text>
        {!countdown && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-1.5"
          >
            {COUNTDOWN_PRESETS.map((preset) => (
              <Pressable
                key={preset.key}
                testID={`countdown-preset-${preset.key}`}
                accessibilityRole="button"
                onPress={() => {
                  setEmoji(preset.emoji);
                  // A title typed by hand stays; one from another preset is replaced.
                  const fromPreset = COUNTDOWN_PRESETS.some(
                    (other) => t(`plans:countdown.presets.${other.key}`) === title,
                  );
                  if (!title.trim() || fromPreset)
                    setTitle(t(`plans:countdown.presets.${preset.key}`));
                  if (preset.key === "birthday") setYearly(true);
                }}
                className="h-9 flex-row items-center gap-1 rounded-full border-2 border-line bg-surface px-3"
              >
                <Text>{preset.emoji}</Text>
                <Text className="text-sm font-bold text-ink">
                  {t(`plans:countdown.presets.${preset.key}`)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
        <View className="flex-row flex-wrap gap-2">
          {EMOJI.map((choice) => {
            const chosen = emoji === choice;
            return (
              <Pressable
                key={choice}
                accessibilityRole="radio"
                accessibilityLabel={choice}
                accessibilityState={{ selected: chosen }}
                onPress={() => setEmoji(chosen ? "" : choice)}
                className={`size-11 items-center justify-center rounded-2xl ${chosen ? "bg-brand-soft" : "bg-surface-2"}`}
                style={chosen ? sticker(colors, "sm") : undefined}
              >
                <Text className="text-2xl leading-8">{choice}</Text>
              </Pressable>
            );
          })}
        </View>
        <TextField
          testID="countdown-title"
          label={t("plans:countdown.form.title")}
          placeholder={t("plans:countdown.form.titlePlaceholder")}
          value={title}
          maxLength={60}
          onChangeText={setTitle}
        />
        <View className="gap-1.5">
          <Text className="px-1 text-sm font-bold text-ink-soft">
            {t("plans:countdown.form.date")}
          </Text>
          <Pressable
            testID="countdown-date"
            accessibilityRole="button"
            onPress={() => setPicking("date")}
            className={`min-h-12 justify-center rounded-2xl border-2 bg-surface px-4 ${past ? "border-danger" : "border-line"}`}
          >
            <Text className={`text-base font-bold ${date ? "text-ink" : "text-ink-faint"}`}>
              {date ? formatDay(date, i18n.language, today) : t("mobile:plans.choose")}
            </Text>
          </Pressable>
          {past && <ErrorNote>{t("plans:countdown.form.past")}</ErrorNote>}
        </View>
        <Section>
          <SwitchRow
            testID="countdown-yearly"
            label={t("plans:countdown.form.yearly")}
            hint={t("plans:countdown.form.yearlyHint")}
            value={yearly}
            onChange={setYearly}
          />
        </Section>
        <View className="gap-2">
          <Text className="px-1 text-sm font-bold text-ink-soft">
            {t("plans:countdown.form.sharing")}
          </Text>
          <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-2">
            {SHARING.map((choice) => {
              const selected = sharing === choice.value;
              return (
                <Pressable
                  key={choice.key}
                  testID={`countdown-sharing-${choice.key}`}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setSharing(choice.value);
                    if (choice.value === plans.CountdownSharing.CHOSEN) setPicking("friends");
                  }}
                  className={`rounded-full px-3 py-2 ${selected ? "bg-brand" : "bg-surface-2"}`}
                >
                  <Text className={`text-sm font-black ${selected ? "text-on-brand" : "text-ink"}`}>
                    {choice.value === plans.CountdownSharing.CHOSEN && sharedWith.length > 0
                      ? t("plans:free.audience.chosenCount", { count: sharedWith.length })
                      : t(`plans:countdown.sharing.${choice.key}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {sharing === plans.CountdownSharing.PROFILE && (
            <Text className="px-1 text-xs text-ink-soft">
              {t("plans:countdown.form.profileHint")}
            </Text>
          )}
        </View>
        <Button
          testID="countdown-save"
          size="lg"
          block
          loading={save.isPending}
          disabled={!title.trim() || !date || needsPeople || past}
          onPress={() => save.mutate()}
        >
          {countdown ? t("plans:plan.save") : t("plans:countdown.create")}
        </Button>
      </ScrollView>
      <DaySheet
        visible={picking === "date"}
        title={t("plans:countdown.form.date")}
        value={date}
        today={today}
        // A yearly day may be long past (a birthday); a one-off one lies ahead.
        minDay={yearly ? "1900-01-01" : today}
        maxDay={addDays(today, 365 * 10)}
        zone={zone}
        confirmLabel={t("plans:picker.confirm")}
        // iOS reports every turn of the wheel; the picker closes on its own.
        onChange={setDate}
        onClose={() => setPicking(null)}
      />
      <FriendPicker
        testID="countdown-friend"
        visible={picking === "friends"}
        title={t("plans:countdown.form.chooseTitle")}
        initial={sharedWith}
        confirmLabel={t("plans:picker.confirm")}
        onConfirm={(users) => {
          setSharedWith(users);
          setPicking(null);
        }}
        onClose={() => setPicking(null)}
      />
    </Sheet>
  );
}
