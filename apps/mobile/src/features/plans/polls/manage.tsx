import { useMutation, useQueryClient } from "@tanstack/react-query";
import { fromDate, type plans, toDate } from "@tokuly/api";
import {
  answerPoll,
  buildSlots,
  rememberPlan,
  slotDay,
  slotText,
  todayYmd,
} from "@tokuly/core/plans";
import { POLL_DESCRIPTION_MAX, POLL_TITLE_MAX } from "@tokuly/core/plans/rules";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Button } from "#/components/button";
import { SwitchRow } from "#/components/form-rows";
import { Section } from "#/components/page";
import { Sheet } from "#/components/sheet";
import { TextField } from "#/components/text-field";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { asPollViewer, showPlanError } from "../actions";
import { usePlanZone } from "../data";
import { PLAN_EMOJI } from "../plan-form";
import { DayPicker } from "./day-picker";
import { DeadlineField } from "./poll-form";

/**
 * Decides the poll: a candidate (the best one to start with), and an emoji
 * and a place for the plan it becomes. Everyone who said ○ or △ to the day
 * is invited; the plan opens in place of the poll.
 */
export function FinalizeSheet({ poll, onClose }: { poll: plans.Poll; onClose(): void }) {
  const { t, i18n } = useTranslation("plans");
  const { colors } = useTheme();
  const zone = usePlanZone();
  const queryClient = useQueryClient();
  const [slotId, setSlotId] = useState(poll.bestSlotId);
  const [emoji, setEmoji] = useState("");
  const [place, setPlace] = useState("");

  const finalize = useMutation({
    mutationFn: () =>
      asPollViewer((service) =>
        answerPoll(
          queryClient,
          poll,
          service.finalizePoll({
            pollId: poll.id,
            slotId,
            emoji,
            place: place.trim() ? { name: place.trim() } : undefined,
            description: "",
          }),
        ),
      ),
    onSuccess: (response) => {
      if (!response) return;
      // The plan it became is new: nothing reads it yet.
      rememberPlan(queryClient, response.plan);
      onClose();
      if (response.plan) router.push(`/plans/${response.plan.id}`);
    },
    onError: showPlanError,
  });

  return (
    <Sheet visible onClose={onClose} dismissible={!finalize.isPending} testID="poll-finalize">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-3 px-2 pb-2">
        <Text className="text-lg font-black text-ink">{t("poll.finalizeTitle")}</Text>
        <Text className="text-sm text-ink-soft">{t("poll.finalizeLead")}</Text>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel={t("poll.finalizeSlot")}
          className="gap-1.5"
        >
          {poll.slots.map((slot, index) => {
            const active = slot.id === slotId;
            return (
              <Pressable
                key={slot.id}
                testID={`poll-finalize-slot-${index}`}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                onPress={() => setSlotId(slot.id)}
                className={`flex-row items-center gap-2 rounded-2xl border-2 px-3 py-2.5 ${active ? "border-ink bg-lime" : "border-line bg-surface"}`}
              >
                <Text
                  numberOfLines={1}
                  className="flex-1 font-black"
                  style={{ color: active ? INK_ON_BRIGHT : colors.ink }}
                >
                  {slot.id === poll.bestSlotId ? "👑 " : ""}
                  {slotText(slot, i18n.language, zone)}
                </Text>
                <Text
                  className="text-sm font-bold"
                  style={{ color: active ? INK_ON_BRIGHT : colors["ink-soft"] }}
                >
                  ○{slot.yesCount} △{slot.maybeCount} ×{slot.noCount}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("plan.form.emoji")}</Text>
        <View className="flex-row flex-wrap gap-2">
          {PLAN_EMOJI.map((choice) => {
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
          testID="poll-finalize-place"
          label={t("plan.form.place")}
          placeholder={t("plan.form.placePlaceholder")}
          value={place}
          maxLength={80}
          onChangeText={setPlace}
        />
        <Button
          testID="poll-finalize-confirm"
          variant="lime"
          size="lg"
          block
          loading={finalize.isPending}
          disabled={!slotId}
          onPress={() => finalize.mutate()}
        >
          {t("poll.finalizeConfirm")}
        </Button>
      </ScrollView>
    </Sheet>
  );
}

/**
 * The creator's changes to an open poll: the texts, the link, the deadline,
 * and the candidates — taken out (their answers go with them) or, for a
 * poll of whole days, more days added.
 */
export function EditPollSheet({ poll, onClose }: { poll: plans.Poll; onClose(): void }) {
  const { t, i18n } = useTranslation(["plans", "mobile"]);
  const { colors } = useTheme();
  const zone = usePlanZone();
  const queryClient = useQueryClient();
  // Mounted while open: the fields start from the poll as it is now.
  const [title, setTitle] = useState(poll.title);
  const [description, setDescription] = useState(poll.description);
  const [openToFriends, setOpenToFriends] = useState(poll.openToFriends);
  const [deadline, setDeadline] = useState(toDate(poll.deadline) ?? null);
  const [added, setAdded] = useState<string[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  // Whole days can be added; candidates with a time keep the times they were made with.
  const dayPoll = poll.slots.every((slot) => slot.start.case === "date");
  const remaining = poll.slots.length - removed.length + added.length;

  const save = useMutation({
    mutationFn: () =>
      asPollViewer((service) =>
        answerPoll(
          queryClient,
          poll,
          service.updatePoll({
            pollId: poll.id,
            title: title.trim(),
            description: description.trim(),
            openToFriends,
            deadline: deadline ? fromDate(deadline) : undefined,
            clearDeadline: !deadline,
            addSlots: buildSlots(added, null, zone),
            removeSlotIds: removed,
          }),
        ),
      ),
    onSuccess: (response) => response && onClose(),
    onError: showPlanError,
  });

  return (
    <Sheet visible onClose={onClose} dismissible={!save.isPending} testID="poll-edit">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-4 px-2 pb-2">
        <Text className="text-lg font-black text-ink">{t("plans:poll.editTitle")}</Text>
        <TextField
          testID="poll-edit-title"
          label={t("plans:poll.form.title")}
          value={title}
          maxLength={POLL_TITLE_MAX}
          onChangeText={setTitle}
        />
        <TextField
          testID="poll-edit-description"
          label={t("plans:poll.form.description")}
          value={description}
          maxLength={POLL_DESCRIPTION_MAX}
          multiline
          onChangeText={setDescription}
        />
        <View className="gap-1.5">
          <Text className="px-1 text-sm font-bold text-ink-soft">{t("plans:poll.editSlots")}</Text>
          {poll.slots.map((slot, index) => {
            const out = removed.includes(slot.id);
            return (
              <View
                key={slot.id}
                className="flex-row items-center gap-2 rounded-2xl bg-surface-2 px-3 py-2"
              >
                <Text
                  numberOfLines={1}
                  className={`flex-1 font-bold ${out ? "text-ink-faint line-through" : "text-ink"}`}
                >
                  {slotText(slot, i18n.language, zone)}
                </Text>
                <Button
                  testID={`poll-edit-slot-${index}`}
                  variant="ghost"
                  size="sm"
                  onPress={() =>
                    setRemoved(out ? removed.filter((id) => id !== slot.id) : [...removed, slot.id])
                  }
                >
                  {out ? t("plans:poll.keepSlot") : t("plans:poll.removeSlot")}
                </Button>
              </View>
            );
          })}
          {removed.length > 0 && (
            <Text className="px-1 text-xs text-ink-soft">{t("plans:poll.removeSlotHint")}</Text>
          )}
        </View>
        {dayPoll && (
          <View className="gap-1.5">
            <Text className="px-1 text-sm font-bold text-ink-soft">{t("plans:poll.addSlots")}</Text>
            <View className="overflow-hidden rounded-card bg-surface p-2" style={sticker(colors)}>
              <DayPicker
                value={added}
                today={todayYmd(zone)}
                taken={poll.slots.map((slot) => slotDay(slot, zone))}
                onChange={setAdded}
              />
            </View>
          </View>
        )}
        <Section>
          <SwitchRow
            testID="poll-edit-open"
            label={t("plans:poll.form.openToFriends")}
            value={openToFriends}
            onChange={setOpenToFriends}
          />
        </Section>
        <DeadlineField value={deadline} onChange={setDeadline} />
        <Button
          testID="poll-edit-save"
          size="lg"
          block
          loading={save.isPending}
          disabled={!title.trim() || remaining < 1}
          onPress={() => save.mutate()}
        >
          {t("plans:plan.save")}
        </Button>
      </ScrollView>
    </Sheet>
  );
}
