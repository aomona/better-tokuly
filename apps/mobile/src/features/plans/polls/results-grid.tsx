import { plans } from "@tokuly/api";
import { ANSWER_MARK, nameOf, slotLabel } from "@tokuly/core/plans";
import { Crown } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ScrollView, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { useTheme } from "#/lib/theme";
import { CHOICES } from "./answer-panel";

/** Every row of the table is this tall, so the fixed column and the scrolling one line up. */
const ROW = "h-14";

/**
 * Everyone's answers as the classic table: a row per candidate, a column per
 * person who answered. The candidates stay put while the people scroll sideways.
 */
export function ResultsGrid({ poll, zone }: { poll: plans.Poll; zone: string }) {
  const { t, i18n } = useTranslation("plans");
  const { colors } = useTheme();
  const answered = poll.participants.filter((participant) => participant.answers.length > 0);
  const top = poll.finalSlotId || poll.bestSlotId;

  return (
    <View className="gap-2">
      <Text className="px-1 text-base font-black text-ink">{t("poll.everyone")}</Text>
      {answered.length === 0 ? (
        <Text className="rounded-card border-2 border-dashed border-line px-4 py-6 text-center text-sm font-bold text-ink-soft">
          {t("poll.gridEmpty")}
        </Text>
      ) : (
        <View testID="poll-grid" className="flex-row overflow-hidden rounded-card bg-surface">
          <View className="w-32">
            <View className={`${ROW} justify-center px-3`}>
              <Text className="text-xs font-black text-ink-faint">{t("poll.gridSlot")}</Text>
            </View>
            {poll.slots.map((slot) => {
              const label = slotLabel(slot, i18n.language, zone);
              return (
                <View
                  key={slot.id}
                  className={`${ROW} justify-center border-t-2 border-line px-3 ${slot.id === top ? "bg-sun/25" : ""}`}
                >
                  <View className="flex-row items-center gap-1">
                    {slot.id === top && <Crown size={12} color={colors.coral} />}
                    <Text numberOfLines={1} className="shrink text-sm font-bold text-ink">
                      {label.day}
                    </Text>
                  </View>
                  {label.time && (
                    <Text numberOfLines={1} className="text-xs text-ink-soft">
                      {label.time}
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              <View className={`${ROW} flex-row`}>
                <View className="w-16 items-center justify-center">
                  <Text className="text-xs font-black text-ink-faint">○ △ ×</Text>
                </View>
                {answered.map((participant) => (
                  <View key={participant.user?.id} className="w-14 items-center justify-center">
                    <Avatar user={participant.user} size="xs" />
                    <Text numberOfLines={1} className="max-w-14 text-[11px] font-bold text-ink">
                      {nameOf(participant.user)}
                    </Text>
                  </View>
                ))}
              </View>
              {poll.slots.map((slot) => (
                <View
                  key={slot.id}
                  className={`${ROW} flex-row border-t-2 border-line ${slot.id === top ? "bg-sun/25" : ""}`}
                >
                  <View className="w-16 items-center justify-center">
                    <Text className="text-xs font-black text-ink">
                      {slot.yesCount} {slot.maybeCount} {slot.noCount}
                    </Text>
                  </View>
                  {answered.map((participant) => {
                    const answer =
                      participant.answers.find((given) => given.slotId === slot.id)?.answer ??
                      plans.PollAnswer.UNSPECIFIED;
                    const choice = CHOICES.find((option) => option.answer === answer);
                    return (
                      <View
                        key={participant.user?.id}
                        className="w-14 items-center justify-center"
                        accessibilityLabel={t(`poll.answer.${choice?.key ?? "none"}`)}
                      >
                        <View
                          className={`size-8 items-center justify-center rounded-xl ${choice?.box ?? ""}`}
                        >
                          <Text
                            className="text-lg font-black"
                            style={{ color: choice?.ink ?? colors["ink-faint"] }}
                          >
                            {ANSWER_MARK[answer] ?? "–"}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      )}
    </View>
  );
}
