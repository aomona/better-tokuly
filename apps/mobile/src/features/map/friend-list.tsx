import { type geo, type social, toMillis } from "@tokuly/api";
import { formatDistance } from "@tokuly/core/format";
import { byDistance, distanceTo, ghostRuleFor, seeEachOther } from "@tokuly/core/map";
import { router } from "expo-router";
import { Battery, BatteryCharging, Plus, Search, X } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, TextInput, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { IconButton } from "#/components/icon-button";
import { Tabs } from "#/components/tabs";
import { sticker, useTheme } from "#/lib/theme";
import { friendName } from "./data";
import { useLocations } from "./locations-store";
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
  ghost,
  includeUnlocated,
  search,
  onSearch,
  onPick,
}: {
  friends: Record<string, social.Friend>;
  locations: geo.FriendLocation[];
  online: Record<string, boolean>;
  now: number;
  ghost?: geo.GetGhostSettingsResponse;
  includeUnlocated: boolean;
  search: string;
  onSearch(value: string): void;
  onPick(userId: string): void;
}) {
  const { t } = useTranslation("map");
  const { t: searchCopy } = useTranslation("search");
  const { t: plans } = useTranslation("plans");
  const { colors } = useTheme();
  const own = useLocations((locations) => locations.own);
  const [sort, setSort] = useState<"distance" | "recent">("distance");
  const needle = search.trim().normalize("NFKC").toLowerCase().replace(/^@/, "");
  const matches = (userId: string) => {
    const friend = friends[userId];
    return [
      friend?.nickname ?? "",
      friend?.user?.displayName ?? "",
      friend?.user?.handle ?? "",
    ].some((value) => value.normalize("NFKC").toLowerCase().includes(needle));
  };
  const onMap = new Set(locations.map((location) => location.userId));
  const unlocated = includeUnlocated
    ? Object.keys(friends).filter((userId) => !onMap.has(userId))
    : [];
  const locatedMatches = locations
    .filter((location) => matches(location.userId))
    .map((location) => ({
      location,
      distance: seeEachOther(location, ghostRuleFor(ghost, location.userId, now), now)
        ? distanceTo(own, location)
        : null,
    }))
    .sort(
      (a, b) =>
        (sort === "distance" ? byDistance(a, b) || 0 : 0) ||
        toMillis(b.location.recordedAt) - toMillis(a.location.recordedAt),
    );
  const unlocatedMatches = unlocated.filter(matches);
  const total = locations.length + unlocated.length;
  const matchingTotal = locatedMatches.length + unlocatedMatches.length;
  const row = (userId: string, location?: geo.FriendLocation, distance?: number | null) => {
    const friend = friends[userId];
    const caption = location
      ? [location.locality, pinLabel(location, now)].filter(Boolean).join(" · ")
      : null;
    const BatteryIcon = location?.charging ? BatteryCharging : Battery;
    return (
      <Pressable
        key={userId}
        testID={`map-friend-${friend?.user?.handle ?? userId}`}
        accessibilityRole="button"
        onPress={() => onPick(userId)}
        className="min-h-14 flex-row items-center gap-3 rounded-control px-2 py-2 active:bg-surface-2"
      >
        <Avatar user={friend?.user} size="md" outlined online={Boolean(online[userId])} />
        <View className="min-w-0 flex-1">
          <Text numberOfLines={1} className="font-bold text-ink">
            {friendName(friend)}
          </Text>
          {caption && (
            <Text numberOfLines={1} className="text-xs text-ink-soft">
              {caption}
            </Text>
          )}
        </View>
        {location?.batteryPercent !== undefined && (
          <View
            className={`flex-row items-center gap-0.5 rounded-full border border-ink px-1.5 py-0.5 ${location.charging ? "bg-mint" : "bg-surface/85"}`}
          >
            <BatteryIcon size={12} color={location.charging ? "#17122b" : colors.ink} />
            <Text
              className={`text-[10px] font-black ${location.charging ? "text-[#17122b]" : "text-ink"}`}
            >
              {location.batteryPercent}
            </Text>
          </View>
        )}
        <Text className="min-w-5 text-right text-xs font-bold text-ink-soft">
          {distance == null ? "–" : formatDistance(distance)}
        </Text>
      </Pressable>
    );
  };

  return (
    <View className="gap-1" testID="map-friend-list-content">
      {includeUnlocated && total > 0 && (
        <View className="mb-2 gap-2">
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push("/plans")}
            className="min-h-11 flex-row items-center gap-2 rounded-full bg-surface/85 px-3 active:opacity-80"
            style={sticker(colors, "sm")}
          >
            <Text className="text-lg">🙌</Text>
            <Text className="font-black text-ink">{plans("free.strip.set")}</Text>
            <Text className="flex-1 text-xs font-bold text-ink-soft">
              {plans("free.strip.setHint")}
            </Text>
            <Plus size={18} color={colors["ink-soft"]} />
          </Pressable>
          <View className="flex-row items-center gap-2 rounded-control border-2 border-line bg-surface px-3">
            <TextInput
              testID="map-friend-search"
              accessibilityLabel={t("list.search")}
              placeholder={t("list.search")}
              placeholderTextColor={colors["ink-soft"]}
              value={search}
              onChangeText={onSearch}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              className="min-h-11 min-w-0 flex-1 py-2 text-sm text-ink"
            />
            {search !== "" && (
              <IconButton
                label={searchCopy("box.clear")}
                icon={<X size={18} color={colors["ink-soft"]} />}
                onPress={() => onSearch("")}
              />
            )}
            {search === "" && <Search size={16} color={colors["ink-soft"]} />}
          </View>
          <Tabs
            testID="map-friend-sort"
            value={sort}
            onChange={setSort}
            items={[
              { value: "distance", label: t("list.byDistance") },
              { value: "recent", label: t("list.byRecent") },
            ]}
          />
        </View>
      )}
      {total === 0 && (
        <View className="items-center gap-2 py-4" testID="map-friend-list-empty">
          <Text className="text-4xl">🫡</Text>
          <Text className="font-black text-ink">{t("noFriendsTitle")}</Text>
          <Text className="text-center text-sm text-ink-soft">{t("noFriendsBody")}</Text>
          <Button size="sm" variant="lime" onPress={() => router.push("/friends")}>
            {t("addFriends")}
          </Button>
        </View>
      )}
      {total > 0 && matchingTotal === 0 && (
        <Text className="px-2 py-4 text-center text-sm text-ink-soft">{t("list.noMatch")}</Text>
      )}
      {locatedMatches.map(({ location, distance }) => row(location.userId, location, distance))}
      {unlocatedMatches.length > 0 && (
        <>
          <Text className="px-1 pt-3 text-xs font-black text-ink-soft">{t("list.notOnMap")}</Text>
          {unlocatedMatches.map((userId) => row(userId))}
        </>
      )}
    </View>
  );
}
