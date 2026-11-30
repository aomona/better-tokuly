import { useMutation, useQueryClient } from "@tanstack/react-query";
import { errorReason, school } from "@tokuly/api";
import { dayLabel, refreshSchool } from "@tokuly/core/school";
import { router, useLocalSearchParams } from "expo-router";
import { Copy } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { EmptyState, ErrorNote, Spinner } from "#/components/page";
import { errorMessage } from "#/lib/errors";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import {
  asAccount,
  NS,
  timetableClient,
  useAccountNow,
  useDay,
  useFriendTimetable,
  useFriendTimetables,
} from "./data";
import { Block, DayClasses } from "./parts";
import { WeekGrid } from "./week-grid";

/**
 * `/school/friend?userId=`: a friend's timetable as they share it (no
 * memos): their week, their day today, and copying it into a new term of
 * the caller's (subjects matched by name). Copying into a term there is
 * already, and its options, stay on the web.
 */
export function FriendScreen() {
  const { userId = "" } = useLocalSearchParams<{ userId: string }>();
  const { t, i18n } = useTranslation(NS);
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [termId, setTermId] = useState("");
  const timetable = useFriendTimetable(userId, termId);
  const friend = useFriendTimetables().data?.find((item) => item.user?.id === userId)?.user;
  const { ms: now, date: today } = useAccountNow(30_000);
  const day = useDay(today, userId);
  const name = friend?.displayName || t("friends.someone");
  const hidden =
    (timetable.isError && errorReason(timetable.error) === "TIMETABLE_NOT_SHARED") ||
    (day.isError && errorReason(day.error) === "TIMETABLE_NOT_SHARED");

  const copy = useMutation({
    mutationFn: (fromTerm: string) =>
      asAccount(() => timetableClient().copyFriendTimetable({ userId, termId: fromTerm })),
    onSuccess: (answer) => {
      if (!answer) return;
      refreshSchool(queryClient, "timetable", "subjects");
      Alert.alert(
        t("copy.done", { count: answer.copiedEntryCount }),
        answer.skippedEntryCount > 0
          ? t("copy.skipped", { count: answer.skippedEntryCount })
          : undefined,
      );
      router.push("/school/timetable");
    },
    onError: (error) => Alert.alert(errorMessage(error, { namespace: NS })),
  });
  const confirmCopy = (fromTerm: string) =>
    Alert.alert(t("copy.lead", { name }), t("copy.note"), [
      { text: t("common:actions.cancel"), style: "cancel" },
      { text: t("copy.action"), onPress: () => copy.mutate(fromTerm) },
    ]);

  if (timetable.isPending && !hidden) return <Spinner />;
  if (hidden || timetable.isError || !timetable.data?.term) {
    const notShared = hidden || !timetable.error;
    return (
      <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
        {notShared ? (
          <EmptyState
            emoji="🙈"
            title={t("errors:TIMETABLE_NOT_SHARED")}
            body={t("friends.notSharedBody")}
          />
        ) : (
          <View className="flex-1 items-center justify-center gap-3 px-4">
            <ErrorNote>{errorMessage(timetable.error, { namespace: NS })}</ErrorNote>
            <Button
              testID="school-friend-timetable-retry"
              variant="secondary"
              loading={timetable.isFetching}
              onPress={() => void timetable.refetch()}
            >
              {t("common:actions.retry")}
            </Button>
          </View>
        )}
      </SafeAreaView>
    );
  }
  const term = timetable.data.term;
  const terms = [term, ...timetable.data.otherTerms.filter((other) => other.id !== term.id)];
  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <ScrollView testID="school-friend" contentContainerClassName="gap-4 px-4 pt-4 pb-12">
        <View className="flex-row items-center gap-3">
          <Avatar user={friend} size="sm" />
          <Text className="flex-1 text-lg font-black text-ink" numberOfLines={1}>
            {t("friends.timetableOf", { name })}
          </Text>
        </View>
        {terms.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2"
          >
            {terms.map((item) => {
              const on = item.id === term.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => setTermId(item.id)}
                  className={`h-9 justify-center rounded-full px-4 ${on ? "bg-ink" : "bg-surface"}`}
                  style={on ? sticker(colors, "sm") : undefined}
                >
                  <Text className={`font-bold ${on ? "text-surface" : "text-ink"}`}>
                    {item.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : (
          <Text className="px-1 font-black text-ink-soft">{term.name}</Text>
        )}
        <WeekGrid term={term} entries={timetable.data.entries} pattern={school.WeekPattern.EVERY} />
        <Button
          testID="school-friend-copy"
          variant="lime"
          icon={<Copy size={18} color={INK_ON_BRIGHT} />}
          loading={copy.isPending}
          onPress={() => confirmCopy(term.id)}
        >
          {t("copy.title")}
        </Button>
        <Block title={t("friends.todayOf", { date: dayLabel(today, i18n.language) })}>
          {day.isPending ? (
            <Spinner />
          ) : day.isError ? (
            <View className="gap-2">
              {day.data && <DayClasses day={day.data} nowMs={now} />}
              <ErrorNote>{errorMessage(day.error, { namespace: NS })}</ErrorNote>
              <Button
                testID="school-friend-day-retry"
                size="sm"
                variant="secondary"
                loading={day.isFetching}
                onPress={() => void day.refetch()}
              >
                {t("common:actions.retry")}
              </Button>
            </View>
          ) : day.data ? (
            <DayClasses day={day.data} nowMs={now} />
          ) : (
            <Text className="text-sm text-ink-soft">{t("day.noClasses")}</Text>
          )}
        </Block>
      </ScrollView>
    </SafeAreaView>
  );
}
