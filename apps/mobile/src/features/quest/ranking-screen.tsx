import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { type quest, toMillis } from "@tokuly/api";
import {
  boardRows,
  chosenBoard,
  formatDay,
  PERIOD_KEY,
  type PeriodKey,
  questKeys,
  rankingQueries,
  rankMark,
  seasonStanding,
} from "@tokuly/core/quest";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { EmptyState, Spinner } from "#/components/page";
import { sticker, useTheme } from "#/lib/theme";
import { leaderboardClient, useLocalized } from "./data";
import { BadgeMedal, LevelPill, TitlePill, useBadgeName, useRemainingText } from "./parts";

/** The clock, a tick every minute: enough for a season's "あと3日". */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/**
 * `/quest/ranking`: the running season (a calendar month of XP among
 * friends, with its badge and countdown), the boards — XP by week, season or
 * all time, and the longest streak — and how earlier seasons ended. Only the
 * player and their friends are ever listed. The rules are
 * `@tokuly/core/quest`'s, as on the web.
 */
export function RankingScreen() {
  const { t } = useTranslation("quest");
  const { colors } = useTheme();
  const text = useLocalized();
  const queryClient = useQueryClient();
  const boards = useQuery(rankingQueries.boards(leaderboardClient));
  const [boardKey, setBoardKey] = useState<string | undefined>(undefined);
  const [periodKey, setPeriodKey] = useState<PeriodKey | undefined>(undefined);
  const chosen = chosenBoard(boards.data, boardKey, periodKey);
  const [refreshing, setRefreshing] = useState(false);
  const refresh = async () => {
    setRefreshing(true);
    await Promise.all(
      [questKeys.boards, questKeys.leaderboards, questKeys.season].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
    setRefreshing(false);
  };
  const chip = (on: boolean) =>
    `h-9 justify-center rounded-full px-4 ${on ? "bg-ink" : "bg-surface"}`;
  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <ScrollView
        testID="quest-ranking"
        contentContainerClassName="gap-5 px-4 pt-4 pb-12"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />}
      >
        <SeasonCard />
        <View className="gap-3">
          <Text className="px-1 text-lg font-black text-ink">{t("ranking.boards")}</Text>
          {boards.isPending ? (
            <Spinner />
          ) : !chosen ? (
            <EmptyState emoji="🏝️" title={t("ranking.noBoards")} />
          ) : (
            <>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-2"
              >
                {(boards.data ?? []).map((item) => {
                  const on = item.key === chosen.board.key;
                  return (
                    <Pressable
                      key={item.key}
                      testID={`ranking-board-${item.key}`}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: on }}
                      onPress={() => {
                        setBoardKey(item.key);
                        setPeriodKey(undefined);
                      }}
                      className={chip(on)}
                      style={on ? sticker(colors, "sm") : undefined}
                    >
                      <Text className={`font-black ${on ? "text-surface" : "text-ink"}`}>
                        {`${item.emoji} ${text(item.name)}`}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              {chosen.board.periods.length > 1 && (
                <View className="flex-row gap-2">
                  {chosen.board.periods.map((item) => {
                    const on = item === chosen.period;
                    return (
                      <Pressable
                        key={item}
                        testID={`ranking-period-${PERIOD_KEY[item]}`}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: on }}
                        onPress={() => setPeriodKey(PERIOD_KEY[item])}
                        className={chip(on)}
                      >
                        <Text
                          className={`text-sm font-bold ${on ? "text-surface" : "text-ink-soft"}`}
                        >
                          {t(`ranking.periods.${PERIOD_KEY[item]}`)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
              <Board board={chosen.board} period={chosen.period} />
            </>
          )}
        </View>
        <SeasonResults />
      </ScrollView>
    </SafeAreaView>
  );
}

/** One board for one period: the player and their friends, and the player below the top when they are not in it. */
function Board({ board, period }: { board: quest.Leaderboard; period: quest.LeaderboardPeriod }) {
  const { t, i18n } = useTranslation("quest");
  const { colors } = useTheme();
  const text = useLocalized();
  const { data, isPending, isError } = useQuery(
    rankingQueries.board(leaderboardClient, board.key, period),
  );
  const unit = text(board.unit);
  const { rows, gap, lonely } = boardRows(data);
  return (
    <View
      testID="ranking-board"
      className="gap-1 rounded-card bg-surface p-2"
      style={sticker(colors, "sm")}
    >
      {data?.periodStart && data.periodEnd && (
        <Text className="px-3 pt-1.5 pb-1 text-xs font-bold text-ink-faint">
          {t("ranking.range", {
            from: formatDay(data.periodStart, i18n.language),
            to: formatDay(data.periodEnd, i18n.language),
          })}
        </Text>
      )}
      {isPending ? (
        <Spinner />
      ) : isError ? (
        <EmptyState emoji="🛰️" title={t("ranking.error")} />
      ) : rows.length === 0 ? (
        <EmptyState emoji="🏝️" title={t("ranking.empty")} body={t("ranking.emptyBody")} />
      ) : (
        rows.map((entry, index) => (
          <View key={entry.user?.id ?? entry.rank}>
            {gap && index === rows.length - 1 && (
              <Text className="py-1 text-center text-ink-faint">⋯</Text>
            )}
            <EntryRow entry={entry} unit={unit} />
          </View>
        ))
      )}
      {lonely && !isError && (
        <View className="m-1 flex-row items-center gap-3 rounded-2xl bg-surface-2 p-3">
          <Text className="text-2xl">👯</Text>
          <Text className="flex-1 text-sm font-bold text-ink-soft">{t("ranking.lonely")}</Text>
          <Button size="sm" variant="lime" onPress={() => router.push("/friends")}>
            {t("ranking.addFriends")}
          </Button>
        </View>
      )}
    </View>
  );
}

function EntryRow({ entry, unit }: { entry: quest.LeaderboardEntry; unit: string }) {
  const { t } = useTranslation("quest");
  const text = useLocalized();
  const title = text(entry.title?.text);
  const ranked = entry.rank > 0;
  const user = entry.user;
  return (
    <Pressable
      testID={entry.me ? "ranking-me" : `ranking-${user?.handle}`}
      accessibilityLabel={t("ranking.rowLabel", {
        name: user?.displayName ?? "",
        rank: entry.rank,
        value: Number(entry.value).toLocaleString(),
        unit,
      })}
      disabled={!user || entry.me}
      onPress={() => user && router.push(`/u/${user.handle}`)}
      className={`flex-row items-center gap-3 rounded-2xl px-2 py-2 ${entry.me ? "bg-brand-soft" : ""}`}
    >
      <Text className="w-8 text-center text-lg font-black text-ink">{rankMark(entry.rank)}</Text>
      <Avatar user={user} size="sm" />
      <View className="flex-1 gap-1">
        <Text numberOfLines={1} className="font-black text-ink">
          {user?.displayName}
        </Text>
        <View className="flex-row flex-wrap items-center gap-1">
          <LevelPill level={entry.level} />
          {title ? <TitlePill title={title} /> : null}
          {entry.me && (
            <Text className="overflow-hidden rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-black text-on-brand">
              {t("ranking.you")}
            </Text>
          )}
        </View>
      </View>
      <Text className="font-black text-ink">
        {ranked ? `${Number(entry.value).toLocaleString()} ${unit}` : t("ranking.unranked")}
      </Text>
    </Pressable>
  );
}

/** The season that is running: the badge to win, where the player stands, and how long is left. */
function SeasonCard() {
  const { t, i18n } = useTranslation("quest");
  const { colors } = useTheme();
  const text = useLocalized();
  const badgeName = useBadgeName();
  const left = useRemainingText();
  const now = useNow();
  const { data: season, isPending } = useQuery(rankingQueries.season(leaderboardClient));
  if (isPending) return <Spinner />;
  if (!season) return null;
  const standing = seasonStanding(season);
  const stats = [
    [t("season.xp"), Number(season.xp).toLocaleString()],
    [
      t("season.rank"),
      season.rank > 0 ? t("season.rankOf", { rank: season.rank, size: season.groupSize }) : "–",
    ],
    [
      t("season.badgeLine"),
      standing === "noContest" ? "–" : t("season.topN", { rank: season.badgeRank }),
    ],
  ];
  return (
    <View
      testID="quest-season"
      className="overflow-hidden rounded-card bg-surface"
      style={sticker(colors)}
    >
      <View className="flex-row items-center gap-4 bg-brand p-5">
        {season.badge && (
          <Pressable
            accessibilityLabel={badgeName(season.badge)}
            onPress={() => season.badge && router.push(`/quest/badges/${season.badge.key}`)}
          >
            <BadgeMedal badge={season.badge} owned size="md" />
          </Pressable>
        )}
        <View className="flex-1 gap-1">
          <Text className="text-xs font-black text-on-brand" style={{ opacity: 0.8 }}>
            {t("season.title")}
          </Text>
          <Text className="text-xl font-black text-on-brand">{text(season.name)}</Text>
          <Text className="text-sm font-bold text-on-brand">
            {`${formatDay(season.startsOn, i18n.language)} – ${formatDay(season.endsOn, i18n.language)}`}
          </Text>
          {season.endsAt && (
            <Text className="self-start overflow-hidden rounded-full bg-surface px-2.5 py-0.5 text-xs font-black text-ink">
              {t("season.endsIn", { left: left(toMillis(season.endsAt), now) })}
            </Text>
          )}
        </View>
      </View>
      <View className="flex-row border-t-2 border-ink">
        {stats.map(([label, value], index) => (
          <View
            key={label}
            className={`flex-1 items-center px-2 py-3 ${index > 0 ? "border-l-2 border-line" : ""}`}
          >
            <Text className="text-lg font-black text-ink">{value}</Text>
            <Text className="text-xs font-bold text-ink-faint">{label}</Text>
          </View>
        ))}
      </View>
      <Text
        className={`border-t-2 border-line px-4 py-3 text-sm font-bold ${standing === "winning" ? "text-success" : "text-ink-soft"}`}
      >
        {standing === "noContest"
          ? t("season.noContest")
          : standing === "winning"
            ? t("season.winning")
            : t("season.chasing", { rank: season.badgeRank })}
      </Text>
    </View>
  );
}

/** How earlier seasons ended. */
function SeasonResults() {
  const { t } = useTranslation("quest");
  const { colors } = useTheme();
  const text = useLocalized();
  const query = useInfiniteQuery(rankingQueries.seasonResults(leaderboardClient));
  const seasons = query.data?.pages.flatMap((page) => page.seasons) ?? [];
  if (seasons.length === 0) return null;
  return (
    <View className="gap-3">
      <Text className="px-1 text-lg font-black text-ink">{t("season.past")}</Text>
      <View className="rounded-card bg-surface px-4" style={sticker(colors, "sm")}>
        {seasons.map((season, index) => (
          <View
            key={season.id}
            className={`flex-row items-center gap-3 py-3 ${index > 0 ? "border-t-2 border-line" : ""}`}
          >
            {season.badge && <BadgeMedal badge={season.badge} owned={season.badgeWon} size="sm" />}
            <View className="flex-1">
              <Text numberOfLines={1} className="font-black text-ink">
                {text(season.name)}
              </Text>
              <Text className="text-xs font-bold text-ink-faint">
                {[
                  t("xp.amount", { xp: Number(season.xp).toLocaleString() }),
                  season.badgeWon ? t("season.won") : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
            <Text className="font-black text-ink">
              {season.rank > 0
                ? t("season.rankOf", { rank: season.rank, size: season.groupSize })
                : "–"}
            </Text>
          </View>
        ))}
      </View>
      {query.hasNextPage && (
        <Button
          variant="ghost"
          loading={query.isFetchingNextPage}
          onPress={() => void query.fetchNextPage()}
        >
          {t("mobile:ask.more")}
        </Button>
      )}
    </View>
  );
}
