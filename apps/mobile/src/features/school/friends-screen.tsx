import { clock, friendNow } from "@tokuly/core/school";
import { router } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "#/components/avatar";
import { EmptyState, Spinner } from "#/components/page";
import { sticker, useTheme } from "#/lib/theme";
import { NS, useAccountNow, useFriendTimetables } from "./data";
import { LoadFailed, SubjectPill } from "./parts";

/**
 * `/school/friends`: the friends who share their timetable with the
 * caller, each with the class they are in now or their next one today.
 * The free periods shared with them stay on the web.
 */
export function FriendsScreen() {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const timetables = useFriendTimetables();
  const { ms: now, date: today } = useAccountNow(30_000);
  if (timetables.isPending) return <Spinner />;
  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <FlatList
        testID="school-friends"
        data={timetables.data ?? []}
        refreshControl={
          <RefreshControl
            refreshing={timetables.isRefetching}
            onRefresh={() => void timetables.refetch()}
          />
        }
        keyExtractor={(item) => item.user?.id ?? ""}
        contentContainerClassName="gap-2 px-4 pt-4 pb-12"
        ListHeaderComponent={
          <Text className="px-1 pb-2 text-sm text-ink-soft">{t("friends.lead")}</Text>
        }
        ListEmptyComponent={
          timetables.isError ? (
            <LoadFailed
              testID="school-friends-failed"
              error={timetables.error}
              onRetry={() => void timetables.refetch()}
            />
          ) : (
            <EmptyState emoji="🤝" title={t("friends.empty")} body={t("friends.emptyBody")} />
          )
        }
        renderItem={({ item }) => {
          const shown = friendNow(item.now, now, today);
          return (
            <Pressable
              testID={`school-friend-${item.user?.handle}`}
              accessibilityRole="button"
              onPress={() =>
                router.push({ pathname: "/school/friend", params: { userId: item.user?.id ?? "" } })
              }
              className="flex-row items-center gap-3 rounded-card bg-surface p-3"
              style={sticker(colors, "sm")}
            >
              <Avatar user={item.user} />
              <View className="flex-1 gap-1">
                <Text className="font-black text-ink" numberOfLines={1}>
                  {item.user?.displayName}
                </Text>
                <View className="flex-row flex-wrap items-center gap-1.5">
                  {shown.kind === "none" ? (
                    <Text className="text-xs font-bold text-ink-soft">
                      {t("friends.noClassNow")}
                    </Text>
                  ) : (
                    <>
                      {shown.kind === "current" ? (
                        <Text className="overflow-hidden rounded-full bg-live px-2 py-0.5 text-[11px] font-black text-white">
                          {t("now.current")}
                        </Text>
                      ) : (
                        <Text className="text-xs font-bold text-ink-soft">{t("now.next")}</Text>
                      )}
                      <SubjectPill subject={shown.item.subject} />
                      <Text className="text-xs font-bold text-ink-soft">
                        {shown.kind === "current"
                          ? `〜${clock(shown.item.endMinute)}`
                          : `${clock(shown.item.startMinute)}〜`}
                      </Text>
                    </>
                  )}
                </View>
              </View>
              <ChevronRight size={20} color={colors["ink-faint"]} />
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}
