import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ask, type common, errorReason } from "@tokuly/api";
import {
  askKeys,
  complimentQueries,
  countdownClock,
  localized,
  PICK_HOLD_MS,
  roundFinished,
  roundOpensAt,
  stillCooling,
} from "@tokuly/core/ask";
import { formatCoins } from "@tokuly/core/wallet";
import { router } from "expo-router";
import { Shuffle, SkipForward } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { EmptyState, Spinner } from "#/components/page";
import { errorMessage } from "#/lib/errors";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { asAccount, complimentClient } from "./data";
import { showAskError } from "./parts";

/** Tile colours of the four choices, in order (the web's). */
const TINTS = ["sky", "pink", "lime", "sun"] as const;

/**
 * `/ask/polls`: ほめ投票. A round of questions about friends, each answered
 * by picking one of four (who picked is never told), shuffled or skipped;
 * then a cool-down until the next round, with the reward for finishing one.
 * The rules are `@tokuly/core/ask`'s, as on the web. The cool-down counts on
 * this phone's clock: the server refuses an early start, and the clock stays
 * up a little longer then.
 */
export function PollsScreen() {
  const { t } = useTranslation("ask");
  const queryClient = useQueryClient();
  const query = useQuery(complimentQueries.round(complimentClient));
  // Set when this visit finished a round: the reward is celebrated once.
  const [finishedNow, setFinishedNow] = useState(false);
  const [coolingUntil, setCoolingUntil] = useState(0);
  const round = query.data;
  const reason = query.isError ? errorReason(query.error) : undefined;

  const start = async () => {
    setFinishedNow(false);
    const answer = await query.refetch();
    if (answer.data?.state === ask.RoundState.COOLDOWN)
      setCoolingUntil(stillCooling(answer.data, Date.now()));
  };
  const apply = (next: ask.Round | undefined) => {
    if (!next) return;
    if (roundFinished(round, next)) {
      setFinishedNow(true);
      void queryClient.invalidateQueries({ queryKey: askKeys.topFlames });
    }
    queryClient.setQueryData(askKeys.round, next);
  };

  if (query.isPending) return <Spinner />;
  if (reason === "NOT_ENOUGH_FRIENDS")
    return (
      <EmptyState
        emoji="🫂"
        title={t("polls.notEnough")}
        body={t("polls.notEnoughBody")}
        action={
          <Button testID="polls-find-friends" onPress={() => router.push("/friends")}>
            {t("polls.findFriends")}
          </Button>
        }
      />
    );
  if (query.isError || !round)
    return (
      <EmptyState
        emoji="😴"
        title={t("polls.unavailable")}
        body={
          reason === "POLLS_UNAVAILABLE"
            ? t("polls.unavailableBody")
            : errorMessage(query.error, { namespace: "ask" })
        }
        action={
          <Button variant="secondary" onPress={() => query.refetch()}>
            {t("common:actions.retry")}
          </Button>
        }
      />
    );
  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <ScrollView testID="ask-polls" contentContainerClassName="gap-4 px-4 pt-4 pb-12">
        {round.state === ask.RoundState.ACTIVE && round.poll ? (
          <PollView
            key={round.poll.id}
            round={round}
            poll={round.poll}
            onRound={apply}
            onStale={() => query.refetch()}
          />
        ) : (
          <Cooldown
            round={round}
            celebrate={finishedNow}
            coolingUntil={coolingUntil}
            onStart={start}
            starting={query.isFetching}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function PollView({
  round,
  poll,
  onRound,
  onStale,
}: {
  round: ask.Round;
  poll: ask.Poll;
  onRound(round: ask.Round | undefined): void;
  onStale(): void;
}) {
  const { t, i18n } = useTranslation("ask");
  const { colors } = useTheme();
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState<"shuffle" | "skip" | null>(null);
  const locked = picked !== null || busy !== null;
  const fail = (error: unknown) => {
    showAskError(error);
    // The round moved on elsewhere (the web, another phone): show where it is now.
    onStale();
  };
  const vote = async (user: common.UserSummary) => {
    if (locked) return;
    setPicked(user.id);
    const hold = new Promise((resolve) => setTimeout(resolve, PICK_HOLD_MS));
    try {
      const [answer] = await Promise.all([
        asAccount(() => complimentClient().vote({ pollId: poll.id, userId: user.id })),
        hold,
      ]);
      if (answer) onRound(answer.round);
    } catch (error) {
      setPicked(null);
      fail(error);
    }
  };
  const act = async (kind: "shuffle" | "skip") => {
    if (locked) return;
    setBusy(kind);
    try {
      const answer = await asAccount<{ round?: ask.Round }>(() =>
        kind === "shuffle"
          ? complimentClient().shufflePoll({ pollId: poll.id })
          : complimentClient().skipPoll({ pollId: poll.id }),
      );
      if (answer) onRound(answer.round);
    } catch (error) {
      // Everyone who could be shown is on screen already: nothing went wrong.
      if (kind === "shuffle" && errorReason(error) === "NOT_ENOUGH_FRIENDS")
        Alert.alert(t("polls.noOthers"));
      else fail(error);
    } finally {
      setBusy(null);
    }
  };
  const progress = round.answeredCount / Math.max(1, round.pollCount);
  return (
    <>
      <View className="flex-row items-center gap-3">
        <View
          className="h-3 flex-1 overflow-hidden rounded-full border-2 border-ink bg-surface"
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: round.pollCount, now: round.answeredCount }}
        >
          <View className="h-full bg-lime" style={{ width: `${progress * 100}%` }} />
        </View>
        <Text testID="poll-progress" className="text-sm font-black text-ink">
          {t("polls.progress", { current: poll.position, total: round.pollCount })}
        </Text>
      </View>
      <View
        testID="poll-question"
        className="items-center rounded-card bg-brand px-5 py-6"
        style={sticker(colors)}
      >
        <Text className="text-6xl leading-[72px]">{poll.question?.emoji || "🔥"}</Text>
        <Text className="mt-2 text-center text-2xl font-black text-on-brand">
          {localized(poll.question?.text, i18n.language)}
        </Text>
      </View>
      <View className="flex-row flex-wrap justify-between gap-y-3" testID="poll-choices">
        {poll.choices.map((user, index) => {
          const state = picked === null ? "idle" : picked === user.id ? "picked" : "passed";
          return (
            <Pressable
              key={user.id}
              testID={`poll-choice-${index}`}
              accessibilityRole="button"
              accessibilityLabel={t("polls.pick", { name: user.displayName })}
              accessibilityState={{ disabled: locked, selected: state === "picked" }}
              disabled={locked}
              onPress={() => vote(user)}
              className={`w-[48.5%] items-center gap-2 rounded-card px-2 py-4 ${state === "passed" ? "opacity-40" : ""}`}
              style={[
                { backgroundColor: colors[TINTS[index % TINTS.length] ?? "sky"] },
                sticker(colors, state === "picked" ? "md" : "sm"),
              ]}
            >
              <Avatar user={user} size="lg" outlined />
              <Text
                numberOfLines={2}
                className="text-center text-base font-black"
                style={{ color: INK_ON_BRIGHT }}
              >
                {state === "picked" ? `🔥 ${user.displayName}` : user.displayName}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View className="flex-row items-center justify-center gap-3">
        <Button
          testID="poll-shuffle"
          variant="secondary"
          icon={<Shuffle size={16} color={colors.ink} />}
          loading={busy === "shuffle"}
          disabled={locked || poll.shufflesLeft <= 0}
          onPress={() => act("shuffle")}
        >
          {[t("polls.shuffle"), t("polls.shufflesLeft", { count: poll.shufflesLeft })].join(" ")}
        </Button>
        <Button
          testID="poll-skip"
          variant="ghost"
          icon={<SkipForward size={16} color={colors.ink} />}
          loading={busy === "skip"}
          disabled={locked}
          onPress={() => act("skip")}
        >
          {t("polls.skip")}
        </Button>
      </View>
      <Text className="text-center text-xs font-bold text-ink-faint">{t("polls.secret")}</Text>
    </>
  );
}

/** The wait for the next round, and the reward when this visit finished one. */
function Cooldown({
  round,
  celebrate,
  coolingUntil,
  onStart,
  starting,
}: {
  round: ask.Round;
  celebrate: boolean;
  coolingUntil: number;
  onStart(): void;
  starting: boolean;
}) {
  const { t } = useTranslation("ask");
  const { colors } = useTheme();
  const opensAt = roundOpensAt(round, coolingUntil);
  const left = opensAt - useNowUntil(opensAt);
  return (
    <View testID="poll-cooldown" className="gap-4">
      <View className="items-center rounded-card bg-surface px-5 py-8" style={sticker(colors)}>
        <Text className="text-6xl leading-[72px]">{celebrate ? "🎉" : "⏳"}</Text>
        {celebrate && <Text className="mt-2 text-2xl font-black text-ink">{t("polls.done")}</Text>}
        {celebrate &&
          (round.rewardCoins > 0n ? (
            <View
              testID="poll-reward"
              className="mt-3 flex-row items-center gap-2 rounded-full bg-lime px-4 py-2"
              style={sticker(colors, "sm")}
            >
              <Text className="text-sm font-black" style={{ color: INK_ON_BRIGHT }}>
                {t("polls.doneReward")}
              </Text>
              <Text className="font-black" style={{ color: INK_ON_BRIGHT }}>
                {`🪙 +${formatCoins(round.rewardCoins)}`}
              </Text>
            </View>
          ) : (
            <Text className="mt-2 text-sm font-bold text-ink-soft">{t("polls.doneNoReward")}</Text>
          ))}
        {left > 0 ? (
          <>
            <Text className="mt-5 text-sm font-bold text-ink-soft">{t("polls.next")}</Text>
            <Text
              testID="poll-countdown"
              accessibilityRole="timer"
              className="mt-1 text-5xl font-black text-ink"
            >
              {countdownClock(left)}
            </Text>
          </>
        ) : (
          <>
            <Text className="mt-5 text-lg font-black text-ink">{t("polls.ready")}</Text>
            <View className="mt-3">
              <Button
                testID="poll-start"
                size="lg"
                variant="lime"
                loading={starting}
                onPress={onStart}
              >
                {t("polls.start")}
              </Button>
            </View>
          </>
        )}
      </View>
      <Button
        testID="poll-see-flames"
        variant="secondary"
        onPress={() => router.push("/ask/flames")}
      >
        {t("polls.seeFlames")}
      </Button>
    </View>
  );
}

/** Now, ticking once a second until `until` has passed (for a countdown on screen). */
function useNowUntil(until: number): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    setNow(Date.now());
    if (until <= Date.now()) return;
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= until) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);
  return now;
}
