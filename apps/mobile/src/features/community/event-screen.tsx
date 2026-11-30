import { useMutation, useQueryClient } from "@tanstack/react-query";
import { community } from "@tokuly/api";
import {
  communityKeys,
  eventPhase,
  isMember,
  placesLeft,
  timeoutUntilMs,
} from "@tokuly/core/community";
import { router } from "expo-router";
import { CalendarClock, MapPin, Video } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { EmptyState, Spinner } from "#/components/page";
import { errorMessage } from "#/lib/errors";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { asAccount, eventClient, itemsOf, NS, useAttendees, useCommunity, useEvent } from "./data";
import { MyAnswerChip, useEventTime } from "./event-parts";

const A = community.AttendanceStatus;
const R = community.RsvpAnswer;

/**
 * `/g/<handle>/e/<id>`: an event — when, where, what, who organises it and
 * how full it is — the member's answer (going, interested, not going; a
 * full event puts "going" on the waitlist), and who answered. Editing,
 * cancelling, check-in and comments stay on the web.
 */
export function EventScreen({ handle, eventId }: { handle: string; eventId: string }) {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const c = useCommunity(handle).data;
  const query = useEvent(eventId);
  const event = query.data;
  const when = useEventTime();
  if (query.isPending) return <Spinner />;
  if (!event || (c && event.communityId !== c.id))
    return <EmptyState emoji="🫥" title={t("event.gone")} />;
  const phase = eventPhase(event, Date.now());
  const left = placesLeft(event);
  const chip = (fill: string, label: string, light = false) => (
    <Text
      className={`overflow-hidden rounded-full px-2 py-0.5 text-[11px] font-black ${fill} ${light ? "text-white" : ""}`}
      style={light ? undefined : { color: INK_ON_BRIGHT }}
    >
      {label}
    </Text>
  );
  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <ScrollView
        testID="community-event"
        contentContainerClassName="gap-4 px-4 pt-4 pb-12"
        refreshControl={
          <RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} />
        }
      >
        <View className="gap-3 rounded-card bg-surface p-4" style={sticker(colors)}>
          <View className="flex-row flex-wrap gap-1.5">
            {event.cancelled && chip("bg-coral", t("event.cancelled"), true)}
            {!event.cancelled && phase === "running" && chip("bg-lime", t("event.running"))}
            {!event.cancelled && phase === "over" && chip("bg-surface-3", t("event.over"))}
            <MyAnswerChip event={event} />
          </View>
          <Text className={`text-2xl font-black text-ink ${event.cancelled ? "line-through" : ""}`}>
            {event.title}
          </Text>
          {event.cancelled && event.cancelReason ? (
            <Text
              className="rounded-2xl bg-sun px-3 py-2 text-sm font-bold"
              style={{ color: INK_ON_BRIGHT }}
            >
              {t("event.cancelReason", { reason: event.cancelReason })}
            </Text>
          ) : null}
          <View className="flex-row gap-3">
            <CalendarClock size={20} color={colors["ink-soft"]} />
            <Text className="flex-1 font-bold text-ink" accessibilityLabel={t("event.when")}>
              {when(event)}
            </Text>
          </View>
          <View className="flex-row gap-3">
            {event.online ? (
              <Video size={20} color={colors["ink-soft"]} />
            ) : (
              <MapPin size={20} color={colors["ink-soft"]} />
            )}
            <View className="flex-1" accessibilityLabel={t("event.where")}>
              {event.online ? (
                <>
                  <Text className="font-bold text-ink">{t("event.online")}</Text>
                  <Text className="text-sm text-ink-soft">
                    {event.onlineUrl || t("event.onlineUrlHint")}
                  </Text>
                </>
              ) : (
                <>
                  <Text className="font-bold text-ink">{event.place?.name}</Text>
                  {event.place?.address ? (
                    <Text className="text-sm text-ink-soft">{event.place.address}</Text>
                  ) : null}
                </>
              )}
            </View>
          </View>
          {event.description ? (
            <Text className="text-base text-ink">{event.description}</Text>
          ) : null}
          {event.organizer && (
            <Pressable
              onPress={() => event.organizer && router.push(`/u/${event.organizer.handle}`)}
              className="flex-row items-center gap-2"
            >
              <Avatar user={event.organizer} size="sm" />
              <Text className="text-sm text-ink-soft">{t("event.organizer")}</Text>
              <Text numberOfLines={1} className="flex-1 text-sm font-bold text-ink">
                {event.organizer.displayName || event.organizer.handle}
              </Text>
            </Pressable>
          )}
          <View className="flex-row flex-wrap gap-1.5">
            {chip(
              "bg-surface-2",
              event.capacity > 0
                ? t("event.goingOf", { count: event.goingCount, capacity: event.capacity })
                : t("event.going", { count: event.goingCount }),
            )}
            {left === 0 && chip("bg-sun", t("event.full"))}
            {event.waitlistCount > 0 &&
              chip("bg-surface-2", t("event.waitlist", { count: event.waitlistCount }))}
            {event.interestedCount > 0 &&
              chip("bg-surface-2", t("event.interested", { count: event.interestedCount }))}
          </View>
          {c && <RsvpBar event={event} c={c} />}
        </View>
        {c && isMember(c) && <Attendees event={event} />}
      </ScrollView>
    </SafeAreaView>
  );
}

/** The member's answer: going, interested, not going. A full event puts "going" on the waitlist. */
function RsvpBar({ event, c }: { event: community.CalendarEvent; c: community.Community }) {
  const { t } = useTranslation(NS);
  const queryClient = useQueryClient();
  const rsvp = useMutation({
    // The answer is the member's who gave it: another account that took over meanwhile hears nothing.
    mutationFn: (answer: community.RsvpAnswer) =>
      asAccount(() => eventClient().rsvp({ eventId: event.id, answer })),
    onSuccess: (answer) => {
      const next = answer?.event;
      if (!next) return;
      queryClient.setQueryData(communityKeys.event(event.id), next);
      void queryClient.invalidateQueries({ queryKey: communityKeys.attendeeLists(event.id) });
      void queryClient.invalidateQueries({ queryKey: communityKeys.eventLists(c.id) });
      void queryClient.invalidateQueries({ queryKey: communityKeys.myEvents });
      const status = next.viewer?.status;
      if (status === A.WAITLISTED)
        Alert.alert(t("event.toast.waitlisted", { position: next.viewer?.waitlistPosition }));
    },
    onError: (error) => Alert.alert(errorMessage(error, { namespace: NS })),
  });
  const now = Date.now();
  if (event.cancelled || eventPhase(event, now) === "over") return null;
  if (!isMember(c))
    return (
      <Text className="rounded-2xl bg-surface-2 px-3 py-2 text-sm text-ink-soft">
        {t("event.joinFirst")}
      </Text>
    );
  if (timeoutUntilMs(c.viewer, now) > 0)
    return (
      <Text className="rounded-2xl bg-surface-2 px-3 py-2 text-sm text-ink-soft">
        {t("reply.timedOut")}
      </Text>
    );
  const status = event.viewer?.status ?? A.UNSPECIFIED;
  const wantsToGo = status === A.GOING || status === A.WAITLISTED;
  const full = placesLeft(event) === 0;
  const option = (answer: community.RsvpAnswer, active: boolean, label: string, testID: string) => (
    <Button
      testID={testID}
      size="sm"
      variant={active ? "lime" : "secondary"}
      disabled={rsvp.isPending}
      onPress={() => !active && rsvp.mutate(answer)}
    >
      {label}
    </Button>
  );
  return (
    <View className="gap-2" accessibilityLabel={t("event.answer")}>
      <View className="flex-row flex-wrap gap-2">
        {option(
          R.GOING,
          wantsToGo,
          status === A.WAITLISTED
            ? t("event.rsvp.waitlisted")
            : full && !wantsToGo
              ? t("event.rsvp.joinWaitlist")
              : t("event.rsvp.going"),
          "event-going",
        )}
        {option(
          R.INTERESTED,
          status === A.INTERESTED,
          t("event.rsvp.interested"),
          "event-interested",
        )}
        {option(R.NOT_GOING, status === A.NOT_GOING, t("event.rsvp.notGoing"), "event-not-going")}
      </View>
      {status === A.WAITLISTED && (
        <Text className="text-sm text-ink-soft">
          {t("event.waitlistHint", { position: event.viewer?.waitlistPosition })}
        </Text>
      )}
    </View>
  );
}

const LISTS = [
  { key: "going", status: A.GOING },
  { key: "waitlisted", status: A.WAITLISTED },
  { key: "interested", status: A.INTERESTED },
] as const;

/** Who answered, by answer (members see this; the community's members only). */
function Attendees({ event }: { event: community.CalendarEvent }) {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const [list, setList] = useState<(typeof LISTS)[number]["key"]>("going");
  const status = LISTS.find((each) => each.key === list)?.status ?? A.GOING;
  const attendees = useAttendees(event.id, status, true);
  const people = itemsOf(attendees.data);
  const counts = {
    going: event.goingCount,
    waitlisted: event.waitlistCount,
    interested: event.interestedCount,
  };
  return (
    <View className="gap-3">
      <Text className="px-1 text-lg font-black text-ink">{t("event.attendees")}</Text>
      <View className="flex-row flex-wrap gap-2">
        {LISTS.map(({ key }) => {
          const on = key === list;
          return (
            <Pressable
              key={key}
              testID={`attendees-${key}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => setList(key)}
              className={`h-9 justify-center rounded-full px-4 ${on ? "bg-ink" : "bg-surface"}`}
              style={on ? sticker(colors, "sm") : undefined}
            >
              <Text className={`text-sm font-bold ${on ? "text-surface" : "text-ink"}`}>
                {`${t(`event.list.${key}`)} ${counts[key]}`}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View
        testID="event-attendees"
        className="gap-1 rounded-card bg-surface p-2"
        style={sticker(colors, "sm")}
      >
        {attendees.isPending ? (
          <Spinner />
        ) : people.length === 0 ? (
          <Text className="py-4 text-center text-sm font-bold text-ink-soft">
            {t("event.nobody")}
          </Text>
        ) : (
          people.map((attendee) => (
            <Pressable
              key={attendee.user?.id}
              testID={`attendee-${attendee.user?.handle}`}
              onPress={() => attendee.user && router.push(`/u/${attendee.user.handle}`)}
              className="flex-row items-center gap-3 rounded-2xl px-2 py-2"
            >
              <Avatar user={attendee.user} size="sm" />
              <Text numberOfLines={1} className="flex-1 font-bold text-ink">
                {attendee.user?.displayName || attendee.user?.handle}
              </Text>
            </Pressable>
          ))
        )}
      </View>
    </View>
  );
}
