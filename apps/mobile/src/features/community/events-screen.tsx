import { community, toMillis } from "@tokuly/api";
import { can, placesLeft } from "@tokuly/core/community";
import { DEFAULT_TIME_ZONE, zonedTime } from "@tokuly/core/format";
import { formatterLocale } from "@tokuly/i18n/language";
import { router } from "expo-router";
import { CalendarPlus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "#/components/button";
import { EmptyState, Spinner } from "#/components/page";
import { useMe } from "#/features/session/store";
import { sticker, useTheme } from "#/lib/theme";
import { itemsOf, NS, useCommunity, useEvents } from "./data";
import { MyAnswerChip } from "./event-parts";

/**
 * `/g/<handle>/events`: a community's events, the coming ones or the ones
 * that are over, and making one for whoever may (the staff, or members
 * where the community lets them).
 */
export function EventsScreen({ handle }: { handle: string }) {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const query = useCommunity(handle);
  const c = query.data;
  const [past, setPast] = useState(false);
  const events = useEvents(c?.id ?? "", past);
  const list = itemsOf(events.data);
  if (query.isPending) return <Spinner />;
  if (!c) return <EmptyState emoji="🫥" title={t("notFound.title")} body={t("notFound.body")} />;
  const tab = (value: boolean, label: string, testID: string) => (
    <Pressable
      testID={testID}
      accessibilityRole="tab"
      accessibilityState={{ selected: past === value }}
      onPress={() => setPast(value)}
      className={`h-9 justify-center rounded-full px-4 ${past === value ? "bg-ink" : "bg-surface"}`}
      style={past === value ? sticker(colors, "sm") : undefined}
    >
      <Text className={`font-bold ${past === value ? "text-surface" : "text-ink"}`}>{label}</Text>
    </Pressable>
  );
  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <ScrollView
        testID="community-events-screen"
        contentContainerClassName="gap-3 px-4 pt-4 pb-12"
        refreshControl={
          <RefreshControl
            refreshing={events.isRefetching}
            onRefresh={() => void events.refetch()}
          />
        }
      >
        <View className="flex-row flex-wrap items-center gap-2">
          {tab(false, t("event.upcoming"), "events-upcoming")}
          {tab(true, t("event.past"), "events-past")}
          <View className="flex-1" />
          {can(c, community.Permission.CREATE_EVENT) && (
            <Button
              testID="event-create"
              size="sm"
              icon={<CalendarPlus size={16} color={colors["on-brand"]} />}
              onPress={() => router.push(`/g/${c.handle}/new-event`)}
            >
              {t("event.create")}
            </Button>
          )}
        </View>
        {events.isPending ? (
          <Spinner />
        ) : list.length === 0 ? (
          <EmptyState
            emoji="🗓️"
            title={past ? t("event.emptyPast") : t("event.empty")}
            body={past ? undefined : t("event.emptyBody")}
          />
        ) : (
          <>
            {list.map((event) => (
              <EventCard key={event.id} event={event} handle={c.handle} />
            ))}
            {events.hasNextPage && (
              <Button
                variant="ghost"
                loading={events.isFetchingNextPage}
                onPress={() => void events.fetchNextPage()}
              >
                {t("mobile:ask.more")}
              </Button>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/** An event in a list: the date as a calendar leaf, then what, where and how full. */
function EventCard({ event, handle }: { event: community.CalendarEvent; handle: string }) {
  const { t, i18n } = useTranslation(NS);
  const { colors } = useTheme();
  const zone = useMe()?.timeZone || DEFAULT_TIME_ZONE;
  const start = event.startsAt ? toMillis(event.startsAt) : 0;
  const [, , day = ""] = zonedTime(start, zone).date.split("-");
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(formatterLocale(i18n.language, Intl.DateTimeFormat), {
      ...options,
      timeZone: zone,
    }).format(new Date(start));
  const month = part({ month: "short" });
  const weekday = part({ weekday: "short" });
  const time = new Intl.DateTimeFormat(formatterLocale(i18n.language, Intl.DateTimeFormat), {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: zone,
  }).format(new Date(start));
  const left = placesLeft(event);
  return (
    <Pressable
      testID={`event-${event.id}`}
      accessibilityRole="button"
      onPress={() => router.push(`/g/${handle}/e/${event.id}`)}
      className="flex-row gap-3 rounded-card bg-surface p-3"
      style={sticker(colors, "sm")}
    >
      <View className="w-14 items-center overflow-hidden rounded-2xl border-2 border-ink bg-surface">
        <Text className="w-full bg-coral py-0.5 text-center text-[11px] font-black text-white">
          {month}
        </Text>
        <Text className="text-2xl font-black text-ink">{String(Number(day))}</Text>
        <Text className="pb-1 text-[11px] font-bold text-ink-soft">{weekday}</Text>
      </View>
      <View className="flex-1 gap-1">
        <Text
          numberOfLines={2}
          className={`font-black text-ink ${event.cancelled ? "line-through" : ""}`}
        >
          {event.title}
        </Text>
        <Text numberOfLines={1} className="text-xs font-bold text-ink-soft">
          {`${time} · ${event.online ? t("event.online") : (event.place?.name ?? "")}`}
        </Text>
        <View className="flex-row flex-wrap items-center gap-1.5">
          {event.cancelled && (
            <Text className="overflow-hidden rounded-full bg-coral px-2 py-0.5 text-[11px] font-black text-white">
              {t("event.cancelled")}
            </Text>
          )}
          <Text className="text-xs font-bold text-ink-soft">
            {event.capacity > 0
              ? t("event.goingOf", { count: event.goingCount, capacity: event.capacity })
              : t("event.going", { count: event.goingCount })}
          </Text>
          {left === 0 && (
            <Text className="overflow-hidden rounded-full bg-sun px-2 py-0.5 text-[11px] font-black">
              {t("event.full")}
            </Text>
          )}
          <MyAnswerChip event={event} />
        </View>
      </View>
    </Pressable>
  );
}
