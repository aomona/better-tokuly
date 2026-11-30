import { useMutation, useQueryClient } from "@tanstack/react-query";
import { plans } from "@tokuly/api";
import { ANSWER_MARK, answerPoll, slotLabel, slotText } from "@tokuly/core/plans";
import { Crown } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { Button } from "#/components/button";
import { TextField } from "#/components/text-field";
import { useMe } from "#/features/session/store";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { asPollViewer, showPlanError } from "../actions";

/** ○ △ ×, each with its colour when picked. */
export const CHOICES = [
  { answer: plans.PollAnswer.YES, key: "yes", box: "bg-lime", ink: INK_ON_BRIGHT },
  { answer: plans.PollAnswer.MAYBE, key: "maybe", box: "bg-sun", ink: INK_ON_BRIGHT },
  { answer: plans.PollAnswer.NO, key: "no", box: "bg-pink", ink: "#ffffff" },
] as const;

/**
 * The viewer's own answers: a row per candidate with ○ △ × big enough for a
 * thumb, "ぜんぶ○", a comment, and one button that sends them all. Taps stay
 * on the phone until sent.
 */
export function AnswerPanel({
  poll,
  open,
  zone,
}: {
  poll: plans.Poll;
  open: boolean;
  zone: string;
}) {
  const { t, i18n } = useTranslation("plans");
  const { colors } = useTheme();
  const me = useMe();
  const queryClient = useQueryClient();
  const mine = poll.participants.find((participant) => participant.user?.id === me?.user?.id);
  const saved: Record<string, plans.PollAnswer> = Object.fromEntries(
    poll.slots
      .filter((slot) => slot.myAnswer !== plans.PollAnswer.UNSPECIFIED)
      .map((slot) => [slot.id, slot.myAnswer]),
  );
  const [edited, setEdited] = useState<Record<string, plans.PollAnswer> | null>(null);
  const [comment, setComment] = useState<string | null>(null);
  const answers = edited ?? saved;
  const text = comment ?? mine?.comment ?? "";
  const changed = edited !== null || comment !== null;
  const answeredAll = poll.slots.every((slot) => answers[slot.id]);
  const top = poll.finalSlotId || poll.bestSlotId;

  const send = useMutation({
    mutationFn: () =>
      asPollViewer((service) =>
        answerPoll(
          queryClient,
          poll,
          service.answerPoll({
            pollId: poll.id,
            // A candidate removed meanwhile is not answered.
            answers: poll.slots.flatMap((slot) => {
              const answer = answers[slot.id];
              return answer ? [{ slotId: slot.id, answer }] : [];
            }),
            comment: text.trim(),
          }),
        ),
      ),
    onSuccess: (response) => {
      if (!response) return;
      setEdited(null);
      setComment(null);
    },
    onError: showPlanError,
  });

  const pick = (slotId: string, answer: plans.PollAnswer) => {
    const next = { ...answers };
    if (next[slotId] === answer) delete next[slotId];
    else next[slotId] = answer;
    setEdited(next);
  };

  return (
    <View testID="poll-answers" className="gap-2">
      <View className="flex-row items-center justify-between px-1">
        <Text className="text-base font-black text-ink">{t("poll.yourAnswers")}</Text>
        {open && (
          <Button
            testID="poll-all-yes"
            variant="ghost"
            size="sm"
            onPress={() =>
              setEdited(
                Object.fromEntries(poll.slots.map((slot) => [slot.id, plans.PollAnswer.YES])),
              )
            }
          >
            {t("poll.allYes")}
          </Button>
        )}
      </View>
      {poll.slots.map((slot, index) => {
        const label = slotLabel(slot, i18n.language, zone);
        const isTop = slot.id === top;
        return (
          <View
            key={slot.id}
            testID={`poll-slot-${index}`}
            className={`flex-row items-center gap-2 rounded-card p-2.5 pl-3.5 ${isTop ? "bg-sun/25" : "bg-surface"}`}
            style={isTop ? sticker(colors, "sm") : undefined}
          >
            <View className="flex-1">
              <View className="flex-row items-center gap-1">
                {isTop && <Crown size={14} color={colors.coral} />}
                <Text numberOfLines={1} className="shrink font-black text-ink">
                  {label.day}
                </Text>
              </View>
              {label.time && <Text className="text-sm font-bold text-ink-soft">{label.time}</Text>}
              <Text className="text-xs font-bold text-ink-faint">
                ○{slot.yesCount} △{slot.maybeCount} ×{slot.noCount}
              </Text>
            </View>
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel={slotText(slot, i18n.language, zone)}
              className="flex-row gap-1.5"
            >
              {CHOICES.map((choice) => {
                const active = answers[slot.id] === choice.answer;
                return (
                  <Pressable
                    key={choice.key}
                    testID={`poll-slot-${index}-${choice.key}`}
                    accessibilityRole="radio"
                    accessibilityLabel={t(`poll.answer.${choice.key}`)}
                    accessibilityState={{ selected: active, disabled: !open }}
                    disabled={!open}
                    onPress={() => pick(slot.id, choice.answer)}
                    className={`size-12 items-center justify-center rounded-2xl border-2 ${active ? `border-ink ${choice.box}` : "border-line bg-surface"} ${open ? "" : "opacity-60"}`}
                  >
                    <Text
                      className="text-2xl font-black"
                      style={{ color: active ? choice.ink : colors["ink-faint"] }}
                    >
                      {ANSWER_MARK[choice.answer]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
      {open ? (
        <View className="gap-3 pt-1">
          <TextField
            testID="poll-comment"
            label={t("poll.comment")}
            placeholder={t("poll.commentPlaceholder")}
            value={text}
            maxLength={140}
            onChangeText={setComment}
          />
          <Button
            testID="poll-send"
            size="lg"
            block
            loading={send.isPending}
            disabled={!changed && poll.answeredByMe}
            onPress={() => send.mutate()}
          >
            {poll.answeredByMe ? t("poll.updateAnswer") : t("poll.sendAnswer")}
          </Button>
          {!answeredAll && changed && (
            <Text className="px-1 text-xs font-bold text-ink-faint">{t("poll.partial")}</Text>
          )}
        </View>
      ) : (
        <Text className="px-1 pt-1 text-sm font-bold text-ink-soft">
          {poll.status === plans.PollStatus.FINALIZED
            ? t("poll.finalizedHint")
            : t("poll.closedHint")}
        </Text>
      )}
    </View>
  );
}
