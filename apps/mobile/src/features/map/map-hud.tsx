import { skipToken, useQuery } from "@tanstack/react-query";
import type { geo, social } from "@tokuly/api";
import { formatDistance } from "@tokuly/core/format";
import { byDistance, distanceTo, ghostRuleFor, pinState, seeEachOther } from "@tokuly/core/map";
import { router } from "expo-router";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useDebounce } from "use-debounce";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { placeClient } from "#/features/places/data";
import { sticker, useTheme } from "#/lib/theme";
import { friendName } from "./data";
import { useLocations } from "./locations-store";

/** The place at the centre of the map. Round to keep nearby pans in the same cache entry. */
export function MapTitle({
  center: [lng, lat],
  zoom,
}: {
  center: readonly [number, number];
  zoom: number;
}) {
  const { t, i18n } = useTranslation("map");
  const { t: mobile } = useTranslation("mobile");
  const { colors } = useTheme();
  const precision = zoom >= 12 ? 3 : zoom >= 8 ? 2 : 1;
  const longitude = Number(lng.toFixed(precision));
  const latitude = Number(lat.toFixed(precision));
  const world = zoom < 4.5;
  const lookupCenter = useMemo(
    () => (world ? null : { lng: longitude, lat: latitude }),
    [world, longitude, latitude],
  );
  // Several region-end events can follow one gesture or animation. Keep the current heading
  // while they settle and reuse the rounded cell for nearby pans.
  const [settledCenter] = useDebounce(lookupCenter, 250);
  const language = i18n.language;
  const { data } = useQuery({
    queryKey: ["geo", "reverse", settledCenter?.lat, settledCenter?.lng, language],
    queryFn: settledCenter
      ? ({ signal }) =>
          placeClient().reverseGeocode({ position: settledCenter, language }, { signal })
      : skipToken,
    staleTime: 10 * 60_000,
    retry: false,
    placeholderData: (previous) => previous,
  });

  const place = settledCenter === null ? undefined : data?.result;
  const name =
    settledCenter === null ? t("world") : place?.name || place?.region || mobile("tabs.map");
  const subtitle = place?.region !== name ? place?.region : undefined;
  return (
    <View pointerEvents="none">
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        className="text-4xl font-black tracking-tight text-ink"
        style={{
          textShadowColor: colors.surface,
          textShadowOffset: { width: 0, height: 2 },
          textShadowRadius: 2,
        }}
      >
        {name}
      </Text>
      <Text
        numberOfLines={1}
        accessibilityElementsHidden={!subtitle}
        importantForAccessibility={subtitle ? "auto" : "no"}
        className="text-sm font-bold text-ink-soft"
      >
        {subtitle || "\u00a0"}
      </Text>
    </View>
  );
}

/** The web map's row of friends, above the app navigation. */
export function FriendCarousel({
  friends,
  pins,
  online,
  ghost,
  now,
  onPick,
}: {
  friends: Record<string, social.Friend>;
  pins: geo.FriendLocation[];
  online: Record<string, boolean>;
  ghost?: geo.GetGhostSettingsResponse;
  now: number;
  onPick(userId: string): void;
}) {
  const { t } = useTranslation("map");
  const { colors } = useTheme();
  const own = useLocations((locations) => locations.own);
  if (Object.keys(friends).length === 0) {
    return (
      <View
        className="mx-4 flex-row items-center gap-2 rounded-card bg-surface/90 p-3"
        style={sticker(colors)}
      >
        <Text className="text-2xl">🫡</Text>
        <View className="min-w-0 flex-1">
          <Text className="text-sm font-black text-ink">{t("noFriendsTitle")}</Text>
          <Text className="text-xs text-ink-soft">{t("noFriendsBody")}</Text>
        </View>
        <Button size="sm" variant="lime" onPress={() => router.push("/friends")}>
          {t("addFriends")}
        </Button>
      </View>
    );
  }

  const located = pins
    .filter(({ userId }) => friends[userId]?.user)
    .map((location) => ({
      location,
      distance: seeEachOther(location, ghostRuleFor(ghost, location.userId, now), now)
        ? distanceTo(own, location)
        : null,
    }))
    .sort(byDistance);
  if (located.length === 0) return null;
  return (
    <View className="items-center" pointerEvents="box-none">
      <ScrollView
        horizontal
        testID="friend-carousel"
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-3 px-4 py-2"
        className="grow-0"
      >
        {located.map(({ location, distance }) => {
          const { userId } = location;
          const friend = friends[userId];
          const name = friendName(friend);
          return (
            <Pressable
              key={userId}
              testID={`map-carousel-friend-${friend?.user?.handle ?? userId}`}
              accessibilityRole="button"
              accessibilityLabel={name}
              onPress={() => onPick(userId)}
              className={`w-16 items-center gap-1 active:opacity-70 ${pinState(location, now) === "live" ? "" : "opacity-70"}`}
            >
              <Avatar user={friend?.user} size="lg" outlined online={Boolean(online[userId])} />
              <Text
                numberOfLines={1}
                className="w-full rounded-full bg-surface/90 px-1.5 text-center text-[10px] font-black text-ink"
              >
                {distance === null ? name : formatDistance(distance)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
