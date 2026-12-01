import type { geo, social } from "@tokuly/api";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { friendName } from "./data";
import { pinLabel } from "./pin-label";

/**
 * Friends with a pin are listed freshest first; everyone else follows when
 * this is the full list. The map's markers are left out of the native screen
 * reader tree, so these rows also provide accessible entry points.
 */
export function FriendList({
  friends,
  locations,
  online,
  now,
  includeUnlocated,
  onPick,
}: {
  friends: Record<string, social.Friend>;
  locations: geo.FriendLocation[];
  online: Record<string, boolean>;
  now: number;
  includeUnlocated: boolean;
  onPick(userId: string): void;
}) {
  const { t } = useTranslation("map");
  const rows = [...locations].sort(
    (a, b) => Number(b.recordedAt?.seconds ?? 0) - Number(a.recordedAt?.seconds ?? 0),
  );
  const onMap = new Set(rows.map((location) => location.userId));
  const unlocated = includeUnlocated
    ? Object.keys(friends).filter((userId) => !onMap.has(userId))
    : [];
  const row = (userId: string, location?: geo.FriendLocation) => {
    const friend = friends[userId];
    return (
      <Pressable
        key={userId}
        testID={`map-friend-${friend?.user?.handle ?? userId}`}
        accessibilityRole="button"
        onPress={() => onPick(userId)}
        className="flex-row items-center gap-3 rounded-control px-1 py-2"
      >
        <Avatar user={friend?.user} size="sm" online={Boolean(online[userId])} />
        <Text numberOfLines={1} className="flex-1 font-bold text-ink">
          {friendName(friend)}
        </Text>
        {location && (
          <Text className="text-xs font-bold text-ink-soft">{pinLabel(location, now)}</Text>
        )}
      </Pressable>
    );
  };

  return (
    <View className="gap-1" testID="map-friend-list">
      <Text className="pr-10 pb-1 text-lg font-black text-ink">{t("list.title")}</Text>
      {rows.length === 0 && unlocated.length === 0 && (
        <View className="items-center gap-2 py-4" testID="map-friend-list-empty">
          <Text className="text-4xl">🫡</Text>
          <Text className="font-black text-ink">{t("noFriendsTitle")}</Text>
          <Text className="text-center text-sm text-ink-soft">{t("noFriendsBody")}</Text>
          <Button size="sm" variant="lime" onPress={() => router.push("/friends")}>
            {t("addFriends")}
          </Button>
        </View>
      )}
      {rows.map((location) => row(location.userId, location))}
      {unlocated.length > 0 && (
        <>
          <Text className="px-1 pt-3 text-xs font-black text-ink-soft">{t("list.notOnMap")}</Text>
          {unlocated.map((userId) => row(userId))}
        </>
      )}
    </View>
  );
}
