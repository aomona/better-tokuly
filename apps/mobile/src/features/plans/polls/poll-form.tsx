import type { common } from "@tokuly/api";
import {
  addDays,
  combine,
  deadlineText,
  formatDay,
  nameOf,
  type PollFormValue,
  pollFormSlots,
  type TimeRange,
  timeOf,
  todayYmd,
  ymd,
} from "@tokuly/core/plans";
import { POLL_DESCRIPTION_MAX, POLL_TITLE_MAX } from "@tokuly/core/plans/rules";
import { Plus, UserPlus, X } from "lucide-react-native";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { SwitchRow } from "#/components/form-rows";
import { ErrorNote, Section } from "#/components/page";
import { TextField } from "#/components/text-field";
import { FriendPicker } from "#/features/friends/friend-picker";
import { sticker, useTheme } from "#/lib/theme";
import { usePlanZone } from "../data";
import { DaySheet, TimeSheet } from "../when-sheets";
import { DayPicker } from "./day-picker";

/**
 * The fields of a new date poll, as on the web: what it is for, the
 * candidate days from a calendar (as whole days, or each at the same
 * times), who is asked, whether friends with the link may answer, a
 * deadline and a note.
 */
export function PollForm({
  value,
  onChange,
  problem,
}: {
  value: PollFormValue;
  onChange(value: PollFormValue): void;
  problem: string | null;
}) {
  const { t, i18n } = useTranslation(["plans", "mobile"]);
  const { colors } = useTheme();
  const zone = usePlanZone();
  const today = todayYmd(zone);
  const [inviting, setInviting] = useState(false);
  const [picking, setPicking] = useState<{ index: number; end: boolean } | null>(null);
  const set = (patch: Partial<PollFormValue>) => onChange({ ...value, ...patch });
  const setTime = (index: number, patch: Partial<TimeRange>) =>
    set({ times: value.times.map((time, i) => (i === index ? { ...time, ...patch } : time)) });
  const slotCount = pollFormSlots(value, zone).length;
  const editing = picking && value.times[picking.index];

  return (
    <View className="gap-4">
      <TextField
        testID="poll-form-title"
        label={t("plans:poll.form.title")}
        placeholder={t("plans:poll.form.titlePlaceholder")}
        value={value.title}
        maxLength={POLL_TITLE_MAX}
        onChangeText={(title) => set({ title })}
      />

      <View className="gap-2">
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("plans:poll.form.days")}</Text>
        <View className="overflow-hidden rounded-card bg-surface p-2" style={sticker(colors)}>
          <DayPicker value={value.days} today={today} onChange={(days) => set({ days })} />
        </View>
        {value.days.length > 0 ? (
          <View className="flex-row flex-wrap gap-1.5">
            {value.days.map((day) => (
              <Pressable
                key={day}
                testID={`poll-form-day-${day}`}
                accessibilityRole="button"
                accessibilityLabel={t("plans:poll.form.removeDay", {
                  day: formatDay(day, i18n.language, today),
                })}
                onPress={() => set({ days: value.days.filter((other) => other !== day) })}
                className="h-8 flex-row items-center gap-1 rounded-full bg-lime pr-2 pl-3"
              >
                <Text className="text-sm font-black text-[#17122b]">
                  {formatDay(day, i18n.language, today)}
                </Text>
                <X size={14} color="#17122b" />
              </Pressable>
            ))}
          </View>
        ) : (
          <Text className="px-1 text-xs text-ink-soft">{t("plans:poll.form.daysHint")}</Text>
        )}
      </View>

      <View className="gap-2">
        <Text className="px-1 text-sm font-bold text-ink-soft">
          {t("plans:poll.form.timeMode")}
        </Text>
        <View accessibilityRole="radiogroup" className="flex-row gap-2">
          {([false, true] as const).map((timed) => (
            <Pressable
              key={String(timed)}
              testID={`poll-form-${timed ? "timed" : "days-only"}`}
              accessibilityRole="radio"
              accessibilityState={{ selected: value.timed === timed }}
              onPress={() => set({ timed })}
              className={`rounded-full px-4 py-2 ${value.timed === timed ? "bg-brand" : "bg-surface-2"}`}
            >
              <Text
                className={`text-sm font-black ${value.timed === timed ? "text-on-brand" : "text-ink"}`}
              >
                {timed ? t("plans:poll.form.withTime") : t("plans:poll.form.dayOnly")}
              </Text>
            </Pressable>
          ))}
        </View>
        {value.timed && (
          <View className="gap-2">
            {value.times.map((time, index) => (
              <View
                // Times are edited in place: their position is who they are.
                key={index}
                className="flex-row items-center gap-2 rounded-2xl bg-surface px-3 py-2"
              >
                <TimeButton
                  testID={`poll-form-time-${index}-from`}
                  label={t("plans:poll.form.from")}
                  value={time.start}
                  onPress={() => setPicking({ index, end: false })}
                />
                <Text className="text-ink-soft">〜</Text>
                <TimeButton
                  testID={`poll-form-time-${index}-until`}
                  label={t("plans:poll.form.until")}
                  value={time.end}
                  onPress={() => setPicking({ index, end: true })}
                />
                <View className="flex-1" />
                {value.times.length > 1 && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t("plans:poll.form.removeTime")}
                    onPress={() => set({ times: value.times.filter((_, i) => i !== index) })}
                    className="size-9 items-center justify-center rounded-full active:bg-surface-2"
                  >
                    <X size={18} color={colors["ink-soft"]} />
                  </Pressable>
                )}
              </View>
            ))}
            <Button
              testID="poll-form-add-time"
              variant="ghost"
              size="sm"
              icon={<Plus size={16} color={colors.ink} />}
              onPress={() => set({ times: [...value.times, { start: "", end: "" }] })}
            >
              {t("plans:poll.form.addTime")}
            </Button>
            <Text className="px-1 text-xs text-ink-soft">{t("plans:poll.form.timesHint")}</Text>
          </View>
        )}
        <Text testID="poll-form-slot-count" className="px-1 text-sm font-black text-ink">
          {t("plans:poll.form.slotCount", { count: slotCount })}
        </Text>
      </View>

      <View className="gap-2">
        <Text className="px-1 text-sm font-bold text-ink-soft">
          {t("plans:poll.form.invitees")}
        </Text>
        {value.invitees.map((user) => (
          <InviteeRow
            key={user.id}
            user={user}
            onRemove={() =>
              set({ invitees: value.invitees.filter((other) => other.id !== user.id) })
            }
          />
        ))}
        <Button
          testID="poll-form-invite"
          variant="secondary"
          icon={<UserPlus size={18} color={colors.ink} />}
          onPress={() => setInviting(true)}
        >
          {t("plans:poll.form.addInvitees")}
        </Button>
      </View>

      <Section>
        <SwitchRow
          testID="poll-form-open"
          label={t("plans:poll.form.openToFriends")}
          hint={t("plans:poll.form.openToFriendsHint")}
          value={value.openToFriends}
          onChange={(openToFriends) => set({ openToFriends })}
        />
      </Section>

      <DeadlineField value={value.deadline} onChange={(deadline) => set({ deadline })} />

      <TextField
        testID="poll-form-description"
        label={t("plans:poll.form.description")}
        placeholder={t("plans:poll.form.descriptionPlaceholder")}
        value={value.description}
        maxLength={POLL_DESCRIPTION_MAX}
        multiline
        onChangeText={(description) => set({ description })}
      />

      {problem && <ErrorNote>{problem}</ErrorNote>}

      <FriendPicker
        testID="poll-friend"
        visible={inviting}
        title={t("plans:poll.form.inviteesTitle")}
        initial={value.invitees}
        confirmLabel={t("plans:picker.confirm")}
        onConfirm={(invitees) => {
          set({ invitees });
          setInviting(false);
        }}
        onClose={() => setInviting(false)}
      />
      {picking && editing && (
        <TimeSheet
          visible
          title={picking.end ? t("plans:poll.form.until") : t("plans:poll.form.from")}
          date={today}
          value={(picking.end ? editing.end : editing.start) || editing.start}
          zone={zone}
          confirmLabel={t("plans:picker.confirm")}
          // iOS reports every turn of the wheel; the sheet closes on its confirm.
          onChange={(time) => setTime(picking.index, picking.end ? { end: time } : { start: time })}
          onClose={() => setPicking(null)}
        />
      )}
    </View>
  );
}

/** A time of the candidates, or the place for one. */
function TimeButton({
  testID,
  label,
  value,
  onPress,
}: {
  testID: string;
  label: string;
  value: string;
  onPress(): void;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-w-20 items-center rounded-xl bg-surface-2 px-3 py-2"
    >
      <Text className={`text-base font-black ${value ? "text-ink" : "text-ink-faint"}`}>
        {value || "--:--"}
      </Text>
    </Pressable>
  );
}

function InviteeRow({ user, onRemove }: { user: common.UserSummary; onRemove(): void }) {
  const { t } = useTranslation("plans");
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center gap-3 rounded-2xl bg-surface px-3 py-2">
      <Avatar user={user} size="sm" />
      <Text numberOfLines={1} className="flex-1 font-black text-ink">
        {nameOf(user)}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("picker.remove", { name: nameOf(user) })}
        onPress={onRemove}
        className="size-9 items-center justify-center rounded-full active:bg-surface-2"
      >
        <X size={18} color={colors["ink-soft"]} />
      </Pressable>
    </View>
  );
}

/**
 * When answers stop: none, or a day and a time picked one after the other
 * (the day first, the time on it once the day's picker closed with a day).
 * iOS reports every turn of a picker's wheel; each picker closes on its own.
 */
export function DeadlineField({
  value,
  onChange,
}: {
  value: Date | null;
  onChange(deadline: Date | null): void;
}) {
  const { t, i18n } = useTranslation(["plans", "mobile"]);
  const { colors } = useTheme();
  const zone = usePlanZone();
  const today = todayYmd(zone);
  const [step, setStep] = useState<"day" | "time" | null>(null);
  // The day picked so far: read when its picker closes, in the same tick as the pick on Android.
  const day = useRef("");
  return (
    <View className="gap-1.5">
      <Text className="px-1 text-sm font-bold text-ink-soft">{t("plans:poll.form.deadline")}</Text>
      <View className="flex-row items-center gap-2">
        <Pressable
          testID="poll-form-deadline"
          accessibilityRole="button"
          onPress={() => {
            day.current = "";
            setStep("day");
          }}
          className="min-h-12 flex-1 justify-center rounded-2xl border-2 border-line bg-surface px-4"
        >
          <Text className={`text-base font-bold ${value ? "text-ink" : "text-ink-faint"}`}>
            {value ? deadlineText(value, i18n.language, zone) : t("mobile:plans.choose")}
          </Text>
        </Pressable>
        {value && (
          <Pressable
            testID="poll-form-deadline-clear"
            accessibilityRole="button"
            accessibilityLabel={t("mobile:plans.noDeadline")}
            onPress={() => onChange(null)}
            className="size-11 items-center justify-center rounded-full active:bg-surface-2"
          >
            <X size={18} color={colors["ink-soft"]} />
          </Pressable>
        )}
      </View>
      <Text className="px-1 text-xs text-ink-soft">{t("plans:poll.form.deadlineHint")}</Text>
      <DaySheet
        visible={step === "day"}
        title={t("plans:poll.form.deadline")}
        value={day.current || (value ? ymd(value, zone) : "")}
        today={today}
        minDay={today}
        maxDay={addDays(today, 365)}
        zone={zone}
        confirmLabel={t("plans:picker.confirm")}
        onChange={(picked) => {
          day.current = picked;
        }}
        onClose={() => setStep(day.current ? "time" : null)}
      />
      <TimeSheet
        visible={step === "time"}
        title={t("plans:poll.form.deadline")}
        date={day.current || today}
        value={value ? timeOf(value, zone) : "21:00"}
        zone={zone}
        confirmLabel={t("plans:picker.confirm")}
        onChange={(time) => onChange(combine(day.current || today, time, zone))}
        onClose={() => setStep(null)}
      />
    </View>
  );
}
