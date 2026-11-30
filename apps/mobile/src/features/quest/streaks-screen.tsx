import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { errorReason, quest, toMillis } from "@tokuly/api";
import { DEFAULT_TIME_ZONE } from "@tokuly/core/format";
import {
  formatDay,
  milestoneProgress,
  questKeys,
  questQueries,
  restoreFailure,
  restoreState,
  type StreakStatus,
  streakStatus,
} from "@tokuly/core/quest";
import { formatCoins } from "@tokuly/core/wallet";
import { router } from "expo-router";
import { MessageCircle } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { EmptyState, Spinner } from "#/components/page";
import { Sheet } from "#/components/sheet";
import { conversationClient } from "#/features/chat/data";
import { useMe } from "#/features/session/store";
import { api } from "#/lib/api";
import { errorMessage } from "#/lib/errors";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { asAccount, useCoins } from "./data";
import { ProgressBar, useRemainingText } from "./parts";

const streakClient = () => api().service(quest.StreakService);

/** The clock, a tick every half minute: enough for "あと5時間". */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** Opens the direct conversation with a friend (not under an account that took over meanwhile). */
async function chatWith(userId: string) {
  try {
    const answer = await asAccount(() => conversationClient().openDirect({ userId }));
    if (answer?.conversation) router.push(`/chat/${answer.conversation.id}`);
  } catch (error) {
    Alert.alert(errorMessage(error));
  }
}

/**
 * `/quest/streaks`: every friend streak 🔥 — how many days, whose turn it is
 * today, the hourglass when one is about to end, the way to the next
 * milestone — and bringing back one that ended within the last day, for
 * coins. The rules are `@tokuly/core/quest`'s, as on the web.
 */
export function StreaksScreen() {
  const { t, i18n } = useTranslation("quest");
  const queryClient = useQueryClient();
  const zone = useMe()?.timeZone || DEFAULT_TIME_ZONE;
  const now = useNow();
  const coins = useCoins();
  const [restoring, setRestoring] = useState<quest.Streak | null>(null);
  const query = useInfiniteQuery(questQueries.streaks(streakClient));

  const restore = useMutation({
    // The coins are the account's that asked; another that took over meanwhile hears nothing of it.
    mutationFn: (streak: quest.Streak) =>
      asAccount((account) =>
        account.api.service(quest.StreakService).restoreStreak({ userId: streak.friend?.id ?? "" }),
      ),
    onSuccess: (answer, streak) => {
      setRestoring(null);
      if (!answer) return;
      void queryClient.invalidateQueries({ queryKey: questKeys.streaks });
      void queryClient.invalidateQueries({ queryKey: questKeys.profiles });
      void coins.refetch();
      Alert.alert(
        t("streaks.restored", {
          name: streak.friend?.displayName ?? "",
          count: answer.streak?.days ?? streak.lostDays,
        }),
      );
    },
    onError: (error) => {
      setRestoring(null);
      void queryClient.invalidateQueries({ queryKey: questKeys.streaks });
      if (restoreFailure(errorReason(error)) === "buy")
        Alert.alert(t("errors:INSUFFICIENT_COINS"), undefined, [
          { text: t("common:actions.cancel"), style: "cancel" },
          { text: t("streaks.buyCoins"), onPress: () => router.push("/wallet") },
        ]);
      else Alert.alert(errorMessage(error, { namespace: "quest" }));
    },
  });

  if (query.isPending) return <Spinner />;
  const pages = query.data?.pages ?? [];
  const offer = pages[0]?.restore;
  const streaks = pages.flatMap((page) => page.streaks);
  const rows = streaks.map((streak) => ({ streak, status: streakStatus(streak, now, zone) }));
  const lost = rows.filter((row) => row.status === "lost");
  const running = rows.filter((row) => row.status !== "lost" && row.status !== "none");
  const cost = offer?.costCoins ?? 0;
  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <ScrollView
        testID="quest-streaks"
        contentContainerClassName="gap-4 px-4 pt-4 pb-12"
        refreshControl={
          <RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} />
        }
      >
        {query.isError ? (
          <EmptyState
            emoji="🛰️"
            title={t("streaks.error")}
            action={
              <Button variant="secondary" onPress={() => void query.refetch()}>
                {t("common:actions.retry")}
              </Button>
            }
          />
        ) : streaks.length === 0 ? (
          <EmptyState
            emoji="🔥"
            title={t("streaks.empty")}
            body={t("streaks.emptyBody")}
            action={
              <Button testID="streaks-start-chat" onPress={() => router.push("/chat")}>
                {t("streaks.startChat")}
              </Button>
            }
          />
        ) : (
          <>
            {lost.length > 0 && (
              <View className="gap-3">
                <Text className="px-1 text-lg font-black text-ink">{t("streaks.lost")}</Text>
                <Text className="px-1 text-sm text-ink-soft">
                  {offer?.available
                    ? t("streaks.restoreHint", { coins: cost })
                    : t("streaks.restoreUsed", {
                        date: offer?.availableAgainOn
                          ? formatDay(offer.availableAgainOn, i18n.language)
                          : "",
                      })}
                </Text>
                {lost.map(({ streak }) => (
                  <LostRow
                    key={streak.friend?.id}
                    streak={streak}
                    now={now}
                    cost={cost}
                    available={Boolean(offer?.available)}
                    onRestore={() => setRestoring(streak)}
                  />
                ))}
              </View>
            )}
            {running.length > 0 && (
              <View className="gap-3">
                <View className="flex-row items-center justify-between px-1">
                  <Text className="text-lg font-black text-ink">{t("streaks.running")}</Text>
                  <Text className="text-sm font-bold text-ink-soft">
                    {t("streaks.count", { count: running.length })}
                  </Text>
                </View>
                {running.map(({ streak, status }) => (
                  <StreakRow key={streak.friend?.id} streak={streak} status={status} now={now} />
                ))}
              </View>
            )}
            {query.hasNextPage && (
              <Button
                variant="ghost"
                loading={query.isFetchingNextPage}
                onPress={() => void query.fetchNextPage()}
              >
                {t("mobile:ask.more")}
              </Button>
            )}
            <Text className="rounded-2xl bg-surface-2 px-4 py-3 text-sm text-ink-soft">
              {t("streaks.rules")}
            </Text>
          </>
        )}
      </ScrollView>
      <Sheet
        visible={restoring !== null}
        onClose={() => setRestoring(null)}
        testID="streak-restore"
      >
        {restoring && (
          <RestoreConfirm
            streak={restoring}
            cost={cost}
            coins={coins.data}
            available={Boolean(offer?.available)}
            now={now}
            busy={restore.isPending}
            onConfirm={() => restore.mutate(restoring)}
          />
        )}
      </Sheet>
    </SafeAreaView>
  );
}

/** Coins are only spent when they are there: short of them, the way is to buy more. */
function RestoreConfirm({
  streak,
  cost,
  coins,
  available,
  now,
  busy,
  onConfirm,
}: {
  streak: quest.Streak;
  cost: number;
  coins: bigint | undefined;
  available: boolean;
  now: number;
  busy: boolean;
  onConfirm(): void;
}) {
  const { t } = useTranslation("quest");
  const state = restoreState({
    cost,
    coins,
    available,
    restorableUntilMs: streak.restorableUntil ? toMillis(streak.restorableUntil) : 0,
    nowMs: now,
  });
  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text className="text-xl font-black text-ink">
          {t("streaks.restoreConfirm.title", {
            name: streak.friend?.displayName ?? "",
            count: streak.lostDays,
          })}
        </Text>
        <Text className="text-sm text-ink-soft">{t("streaks.restoreConfirm.body")}</Text>
      </View>
      <View className="gap-2 rounded-2xl bg-surface-2 p-4">
        <View className="flex-row justify-between">
          <Text className="text-sm font-bold text-ink">{t("streaks.restoreConfirm.cost")}</Text>
          <Text className="text-sm font-black text-ink">{`🪙${formatCoins(BigInt(cost))}`}</Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-sm font-bold text-ink">{t("streaks.restoreConfirm.balance")}</Text>
          <Text className="text-sm font-black text-ink">
            {coins === undefined ? "…" : `🪙${formatCoins(coins)}`}
          </Text>
        </View>
      </View>
      {state === "short" && (
        <View className="gap-2">
          <Text className="text-sm font-bold text-danger">{t("streaks.restoreConfirm.short")}</Text>
          <Button variant="secondary" onPress={() => router.push("/wallet")}>
            {t("streaks.buyCoins")}
          </Button>
        </View>
      )}
      {(state === "used" || state === "over") && (
        <Text className="text-sm font-bold text-danger">
          {t(state === "used" ? "errors:RESTORE_ALREADY_USED" : "errors:RESTORE_WINDOW_OVER")}
        </Text>
      )}
      <Button
        testID="streak-restore-confirm"
        block
        variant="lime"
        loading={busy}
        disabled={state !== "ready"}
        onPress={onConfirm}
      >
        {t("streaks.restoreConfirm.action", { coins: cost })}
      </Button>
    </View>
  );
}

const STATUS_TINT: Record<StreakStatus, string> = {
  none: "text-ink-faint",
  lost: "text-danger",
  expiring: "text-danger",
  mine: "text-brand",
  theirs: "text-ink-soft",
  both: "text-brand",
  done: "text-success",
};

/** A running streak: whose turn it is, the days, the way to the next milestone, and the chat. */
function StreakRow({
  streak,
  status,
  now,
}: {
  streak: quest.Streak;
  status: StreakStatus;
  now: number;
}) {
  const { t } = useTranslation("quest");
  const { colors } = useTheme();
  const left = useRemainingText();
  const friend = streak.friend;
  if (!friend) return null;
  const name = friend.displayName;
  const expiring = status === "expiring";
  const myMove = status === "mine" || status === "both" || expiring;
  const milestone = milestoneProgress(streak);
  const ink = expiring ? { color: INK_ON_BRIGHT } : undefined;
  return (
    <View
      testID={`streak-${friend.handle}`}
      accessibilityLabel={t("streaks.rowLabel", { name, count: streak.days })}
      className={`gap-3 rounded-card p-4 ${expiring ? "bg-sun" : "bg-surface"}`}
      style={sticker(colors, "sm")}
    >
      <View className="flex-row items-center gap-3">
        <Pressable onPress={() => router.push(`/u/${friend.handle}`)}>
          <Avatar user={friend} outlined />
        </Pressable>
        <View className="flex-1">
          <Text numberOfLines={1} className="font-black text-ink" style={ink}>
            {name}
          </Text>
          <Text className={`text-sm font-bold ${expiring ? "" : STATUS_TINT[status]}`} style={ink}>
            {expiring && streak.expiresAt
              ? t("streaks.status.expiring", { left: left(toMillis(streak.expiresAt), now) })
              : t(`streaks.status.${status}`, { name })}
          </Text>
        </View>
        <View className="items-end">
          <Text className="text-3xl font-black text-ink" style={ink}>
            {`${expiring ? "⌛" : "🔥"}${streak.days}`}
          </Text>
          <Text className="text-[11px] font-bold text-ink" style={ink}>
            {t("streaks.daysUnit")}
          </Text>
        </View>
      </View>
      {milestone && (
        <View className="flex-row items-center gap-2">
          <View className="flex-1">
            <ProgressBar
              value={milestone.fraction}
              label={t("streaks.milestoneBar", { name })}
              thin
            />
          </View>
          <Text className="text-xs font-black text-ink" style={ink}>
            {t("streaks.toMilestone", { count: milestone.left, days: milestone.next })}
          </Text>
        </View>
      )}
      <View className="flex-row items-center justify-between gap-3">
        <Text className={`text-xs font-bold ${expiring ? "" : "text-ink-faint"}`} style={ink}>
          {t("streaks.best", { count: streak.bestDays })}
        </Text>
        <Button
          size="sm"
          variant={myMove ? "primary" : "secondary"}
          icon={<MessageCircle size={16} color={myMove ? colors["on-brand"] : colors.ink} />}
          onPress={() => void chatWith(friend.id)}
        >
          {myMove ? t("streaks.keepGoing") : t("streaks.message")}
        </Button>
      </View>
    </View>
  );
}

/** A streak that ended within the last day, and bringing it back for coins. */
function LostRow({
  streak,
  now,
  cost,
  available,
  onRestore,
}: {
  streak: quest.Streak;
  now: number;
  cost: number;
  available: boolean;
  onRestore(): void;
}) {
  const { t } = useTranslation("quest");
  const { colors } = useTheme();
  const left = useRemainingText();
  const friend = streak.friend;
  if (!friend) return null;
  const until = streak.restorableUntil ? toMillis(streak.restorableUntil) : 0;
  return (
    <View
      testID={`streak-lost-${friend.handle}`}
      accessibilityLabel={t("streaks.lostLabel", {
        name: friend.displayName,
        count: streak.lostDays,
      })}
      className="flex-row flex-wrap items-center gap-3 rounded-card bg-surface p-4"
      style={sticker(colors, "sm")}
    >
      <View style={{ opacity: 0.5 }}>
        <Avatar user={friend} outlined />
      </View>
      <View className="flex-1">
        <Text numberOfLines={1} className="font-black text-ink">
          {friend.displayName}
        </Text>
        <Text className="text-sm font-bold text-danger">
          {`💔 ${t("streaks.lostDays", { count: streak.lostDays })}`}
        </Text>
        {until > now && (
          <Text className="text-xs font-bold text-ink-faint">
            {t("streaks.restorableFor", { left: left(until, now) })}
          </Text>
        )}
      </View>
      <Button
        testID={`streak-restore-${friend.handle}`}
        variant="lime"
        size="sm"
        disabled={!available || until <= now}
        onPress={onRestore}
      >
        {[t("streaks.restore"), `🪙${formatCoins(BigInt(cost))}`].join(" ")}
      </Button>
    </View>
  );
}
