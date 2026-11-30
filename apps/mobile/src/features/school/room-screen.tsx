import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { common, engagement, school } from "@tokuly/api";
import { journal, pushTo } from "@tokuly/core/query";
import {
  audienceKey,
  hostControls,
  memberSeconds,
  ROOM_REACTIONS,
  refreshSchool,
  roomReaction,
  schoolKeys,
  schoolQueries,
  studyTime,
} from "@tokuly/core/school";
import { router, Stack, useLocalSearchParams } from "expo-router";
import {
  DoorOpen,
  LogOut,
  MoreHorizontal,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, Text, View } from "react-native";
import { ActionSheet, type SheetAction } from "#/components/action-sheet";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { IconButton } from "#/components/icon-button";
import { EmptyState, Page, Spinner } from "#/components/page";
import { useMe } from "#/features/session/store";
import { api } from "#/lib/api";
import { errorMessage } from "#/lib/errors";
import { realtime } from "#/lib/realtime";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { studiedSecondsAt, syncClock, timerAt } from "./clock";
import { asAccount, NS, roomClient } from "./data";
import { Block, SubjectPill } from "./parts";
import { InviteSheet, RoomSettingsSheet } from "./room-sheets";
import { takeSession, useStudyTimer } from "./session";
import { SubjectChoice } from "./subject-choice";
import { TimerFace, useTicker } from "./timer-card";

const fail = (error: unknown) => Alert.alert(errorMessage(error, { namespace: NS }));

/** A reaction floating over the timer for a few seconds. */
interface Burst {
  id: number;
  emoji: string;
  from: string;
  key: string;
}

let burstId = 0;

/** The categories a room is reported for, in the order they are offered. */
const REPORT_CATEGORIES = [
  ["SPAM", engagement.ReportCategory.SPAM],
  ["HARASSMENT", engagement.ReportCategory.HARASSMENT],
  ["HATE", engagement.ReportCategory.HATE],
  ["SEXUAL", engagement.ReportCategory.SEXUAL],
  ["VIOLENCE", engagement.ReportCategory.VIOLENCE],
  ["SELF_HARM", engagement.ReportCategory.SELF_HARM],
  ["ILLEGAL", engagement.ReportCategory.ILLEGAL],
  ["OTHER", engagement.ReportCategory.OTHER],
] as const;

/**
 * `/school/room?roomId=`: a study room. The shared timer everyone follows,
 * who is here and what they study, the fixed reactions. The host runs the
 * timer, invites and removes people, changes and closes the room; everyone
 * else joins, says what they study, cheers, and leaves.
 */
export function RoomScreen() {
  const { roomId = "" } = useLocalSearchParams<{ roomId: string }>();
  const { t } = useTranslation(NS);
  const queryClient = useQueryClient();
  const {
    data: room,
    isPending,
    isError,
  } = useQuery({
    // Timer changes pushed while the room is read are newer: the journal applies them to the answer.
    ...schoolQueries.room(roomClient, roomId, syncClock),
    persister: journal,
  });
  const [closed, setClosed] = useState(false);
  const [bursts, setBursts] = useState<Burst[]>([]);

  // Live: the room's timer, who comes and goes, the reactions.
  useEffect(() => {
    if (!roomId) return;
    const client = realtime();
    const topic = `study:${roomId}`;
    const key = schoolKeys.room(roomId);
    const reread = () => void queryClient.invalidateQueries({ queryKey: key });
    // In effect (first, or back after a gap), or revoked (removed, uninvited, the room closed):
    // the room as read before may be out of date.
    const { release } = client.subscribe(topic, { onSubscribed: reread, onRevoked: reread });
    const timers: ReturnType<typeof setTimeout>[] = [];
    const off = client.onFrame((frame) => {
      if (frame.body.case !== "school" || frame.topic !== topic) return;
      const event = frame.body.value.event;
      switch (event.case) {
        case "roomTimer": {
          const timer = event.value;
          syncClock(timer);
          pushTo<school.StudyRoom>(queryClient, key, (current) => ({ ...current, timer }));
          return;
        }
        case "roomReaction": {
          const reaction = roomReaction(event.value.reaction);
          if (!reaction) return;
          const burst = {
            id: ++burstId,
            emoji: reaction.emoji,
            from: event.value.from?.displayName ?? "",
            key: reaction.key,
          };
          setBursts((current) => [...current.slice(-3), burst]);
          timers.push(
            setTimeout(
              () => setBursts((current) => current.filter((item) => item.id !== burst.id)),
              3500,
            ),
          );
          return;
        }
        case "roomClosed":
          setClosed(true);
          return;
        default:
          // Presence and study times are the server's to say.
          reread();
      }
    });
    client.start();
    return () => {
      off();
      release();
      for (const timer of timers) clearTimeout(timer);
    };
  }, [roomId, queryClient]);

  if (isPending) return <Spinner />;
  if (isError || !room || closed || room.closedAt) {
    return (
      <Page testID="room-gone">
        <EmptyState
          emoji="🚪"
          title={closed || room?.closedAt ? t("rooms.closedTitle") : t("errors:ROOM_NOT_FOUND")}
          body={t("rooms.closedBody")}
          action={
            <Button onPress={() => router.replace("/school/rooms")}>{t("rooms.backToList")}</Button>
          }
        />
      </Page>
    );
  }
  return <Room room={room} bursts={bursts} />;
}

function Room({ room, bursts }: { room: school.StudyRoom; bursts: Burst[] }) {
  const { t, i18n } = useTranslation(NS);
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const me = useMe();
  const now = useTicker(250);
  const mySession = useStudyTimer((state) => state.session);
  const [joinSubject, setJoinSubject] = useState("");
  const [sheet, setSheet] = useState<"menu" | "settings" | "invite" | "report">();
  const [member, setMember] = useState<school.RoomMember>();
  const key = schoolKeys.room(room.id);
  const isHost = room.host?.id === me?.user?.id;
  const view = timerAt(room.timer, now);
  const controls = hostControls(view);
  const full = room.memberCount >= room.memberCap;

  const toList = () => {
    refreshSchool(queryClient, "rooms", "study");
    router.replace("/school/rooms");
  };
  const join = useMutation({
    mutationFn: () =>
      asAccount(() => roomClient().joinStudyRoom({ roomId: room.id, subjectId: joinSubject })),
    onSuccess: (response) => {
      if (!response) return;
      takeSession(response.session, { heartbeatSeconds: response.heartbeatIntervalSeconds });
      syncClock(response.room?.timer);
      queryClient.setQueryData(key, response.room);
      refreshSchool(queryClient, "study");
    },
    onError: fail,
  });
  const leave = useMutation({
    mutationFn: () => asAccount(() => roomClient().leaveStudyRoom({})),
    onSuccess: (response) => {
      if (!response) return;
      takeSession(response.session);
      Alert.alert(
        t("rooms.leftToast", {
          time: studyTime(response.session?.studiedSeconds ?? 0, i18n.language),
        }),
      );
      toList();
    },
    onError: fail,
  });
  const close = useMutation({
    mutationFn: () => asAccount(() => roomClient().closeStudyRoom({ roomId: room.id })),
    onSuccess: (response) => {
      if (!response) return;
      Alert.alert(t("rooms.closedToast"));
      toList();
    },
    onError: fail,
  });
  const control = useMutation({
    mutationFn: (action: school.TimerAction) =>
      asAccount(() => roomClient().controlStudyRoomTimer({ roomId: room.id, action })),
    onSuccess: (response) => {
      const timer = response?.timer;
      if (!timer) return;
      syncClock(timer);
      queryClient.setQueryData<school.StudyRoom>(key, (current) =>
        current ? { ...current, timer } : current,
      );
    },
    onError: fail,
  });
  const react = useMutation({
    mutationFn: (input: { reaction: school.RoomReaction; toUserId?: string }) =>
      asAccount(() =>
        roomClient().sendStudyRoomReaction({
          reaction: input.reaction,
          toUserId: input.toUserId ?? "",
        }),
      ),
    onError: fail,
  });
  const setSubject = useMutation({
    mutationFn: (subjectId: string) =>
      asAccount(() => roomClient().setStudyRoomSubject({ subjectId })),
    onSuccess: (response) => {
      if (!response) return;
      takeSession(response.session);
      void queryClient.invalidateQueries({ queryKey: key });
    },
    onError: fail,
  });
  const removeMember = useMutation({
    mutationFn: (userId: string) =>
      asAccount(() => roomClient().removeStudyRoomMember({ roomId: room.id, userId })),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: key }),
    onError: fail,
  });
  const report = async (category: engagement.ReportCategory) => {
    try {
      await api()
        .service(engagement.ReportService)
        .createReport({
          subject: { type: common.SubjectType.STUDY_ROOM, id: room.id },
          category,
          text: "",
        });
      Alert.alert(t("mobile:school.report.sent"));
    } catch (error) {
      fail(error);
    }
  };
  const confirmClose = () =>
    Alert.alert(t("rooms.closeTitle"), t("rooms.closeBody"), [
      { text: t("common:actions.cancel"), style: "cancel" },
      { text: t("rooms.close"), style: "destructive", onPress: () => close.mutate() },
    ]);

  const menu: SheetAction[] = isHost
    ? [
        { key: "invite", label: t("rooms.invite"), onPress: () => setSheet("invite") },
        { key: "settings", label: t("rooms.settings"), onPress: () => setSheet("settings") },
        { key: "close", label: t("rooms.close"), destructive: true, onPress: confirmClose },
      ]
    : [
        {
          key: "report",
          label: t("rooms.report"),
          destructive: true,
          onPress: () => setSheet("report"),
        },
      ];

  return (
    <Page testID="room">
      <Stack.Screen
        options={{
          title: room.title,
          headerRight: () => (
            <IconButton
              testID="room-menu"
              label={t("rooms.menu")}
              icon={<MoreHorizontal size={22} color={colors.ink} />}
              onPress={() => setSheet("menu")}
            />
          ),
        }}
      />
      <View
        accessibilityLabel={t("rooms.sharedTimer")}
        className="gap-4 rounded-card bg-surface p-5"
        style={sticker(colors)}
      >
        <View className="flex-row flex-wrap justify-center gap-1.5">
          <Chip>{t(`rooms.audience.${audienceKey(room.audience)}`)}</Chip>
          <Chip>{t("rooms.memberCount", { count: room.memberCount, cap: room.memberCap })}</Chip>
          {!room.hostPresent && <Chip>{t("rooms.hostAway")}</Chip>}
        </View>
        <TimerFace
          view={view}
          studiedSeconds={
            room.joined && mySession?.roomId === room.id
              ? studiedSecondsAt(mySession, now)
              : undefined
          }
        />
        <View
          accessibilityLiveRegion="polite"
          pointerEvents="none"
          className="absolute inset-x-0 top-3 items-center gap-1"
        >
          {bursts.map((burst) => (
            <Text
              key={burst.id}
              className="overflow-hidden rounded-full bg-sun px-3 py-1 text-sm font-black"
              style={{ color: INK_ON_BRIGHT }}
            >
              {`${burst.emoji} ${burst.from}: ${t(`rooms.reactions.${burst.key}`)}`}
            </Text>
          ))}
        </View>

        {isHost && room.joined && (
          <View className="flex-row flex-wrap items-center justify-center gap-2">
            {controls.start && (
              <Button
                testID="room-start"
                variant="lime"
                icon={<Play size={16} color={INK_ON_BRIGHT} />}
                loading={control.isPending}
                onPress={() => control.mutate(school.TimerAction.START)}
              >
                {t("rooms.timer.start")}
              </Button>
            )}
            {controls.pause && (
              <Button
                testID="room-pause"
                variant="secondary"
                icon={<Pause size={16} color={colors.ink} />}
                loading={control.isPending}
                onPress={() => control.mutate(school.TimerAction.PAUSE)}
              >
                {t("timer.pause")}
              </Button>
            )}
            {controls.resume && (
              <Button
                testID="room-resume"
                variant="lime"
                icon={<Play size={16} color={INK_ON_BRIGHT} />}
                loading={control.isPending}
                onPress={() => control.mutate(school.TimerAction.RESUME)}
              >
                {t("timer.resume")}
              </Button>
            )}
            {controls.skip && (
              <IconButton
                testID="room-skip"
                label={t("timer.skip")}
                icon={<SkipForward size={20} color={colors.ink} />}
                onPress={() => control.mutate(school.TimerAction.SKIP)}
              />
            )}
            {controls.reset && (
              <IconButton
                testID="room-reset"
                label={t("rooms.timer.reset")}
                icon={<RotateCcw size={20} color={colors.ink} />}
                onPress={() => control.mutate(school.TimerAction.RESET)}
              />
            )}
          </View>
        )}
        {!isHost && room.joined && view.state === school.TimerState.IDLE && (
          <Text className="text-center text-sm text-ink-soft">
            {t("rooms.waitingForHost", { name: room.host?.displayName ?? "" })}
          </Text>
        )}

        {room.joined ? (
          <>
            <View
              accessibilityLabel={t("rooms.reactionsLabel")}
              className="flex-row justify-center gap-1.5"
            >
              {ROOM_REACTIONS.map((item) => (
                <Pressable
                  key={item.key}
                  testID={`room-react-${item.key}`}
                  accessibilityRole="button"
                  accessibilityLabel={t(`rooms.reactions.${item.key}`)}
                  onPress={() => react.mutate({ reaction: item.reaction })}
                  className="size-11 items-center justify-center rounded-full border-2 border-ink bg-surface active:bg-surface-2"
                >
                  <Text className="text-xl">{item.emoji}</Text>
                </Pressable>
              ))}
            </View>
            <SubjectChoice
              testID="room-my-subject"
              value={mySession?.subject?.id ?? ""}
              onChange={(subjectId) => setSubject.mutate(subjectId)}
            />
            <Button
              testID="room-leave"
              variant="secondary"
              icon={<LogOut size={16} color={colors.ink} />}
              loading={leave.isPending}
              onPress={() => leave.mutate()}
            >
              {t("rooms.leave")}
            </Button>
          </>
        ) : (
          <>
            <SubjectChoice
              testID="room-join-subject"
              value={joinSubject}
              onChange={setJoinSubject}
            />
            <Button
              testID="room-join"
              size="lg"
              icon={<DoorOpen size={20} color={colors["on-brand"]} />}
              loading={join.isPending}
              disabled={full}
              onPress={() => join.mutate()}
            >
              {full ? t("rooms.full") : t("rooms.join")}
            </Button>
            {mySession && (
              <Text className="text-center text-xs text-ink-faint">
                {t("rooms.joinEndsSession")}
              </Text>
            )}
          </>
        )}
      </View>

      <Block title={t("rooms.members", { count: room.memberCount })}>
        {room.members.length === 0 ? (
          <Text className="rounded-card bg-surface-2 px-4 py-5 text-center text-sm font-bold text-ink-soft">
            {t("rooms.nobodyHere")}
          </Text>
        ) : (
          <View testID="room-members" className="gap-2">
            {room.members.map((item) => {
              const self = item.user?.id === me?.user?.id;
              return (
                <Pressable
                  key={item.user?.id}
                  testID={`room-member-${item.user?.handle}`}
                  accessibilityRole={room.joined && !self ? "button" : undefined}
                  disabled={!room.joined || self}
                  onPress={() => setMember(item)}
                  className={`flex-row items-center gap-3 rounded-2xl px-3 py-2.5 ${self ? "border-2 border-ink bg-surface" : "bg-surface-2"}`}
                >
                  <Avatar user={item.user} outlined />
                  <View className="flex-1 gap-0.5">
                    <View className="flex-row items-center gap-1.5">
                      <Text numberOfLines={1} className="shrink font-bold text-ink">
                        {item.user?.displayName ?? ""}
                      </Text>
                      {item.host && (
                        <Text className="overflow-hidden rounded-full bg-ink px-1.5 text-[10px] font-black text-surface">
                          {t("rooms.hostBadge")}
                        </Text>
                      )}
                    </View>
                    <View className="flex-row items-center gap-1.5">
                      <SubjectPill subject={item.subject} />
                      <Text className="text-xs font-bold text-ink-soft">
                        {studyTime(memberSeconds(item, view), i18n.language)}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </Block>

      <ActionSheet
        visible={sheet === "menu"}
        title={room.title}
        actions={menu}
        onClose={() => setSheet(undefined)}
      />
      <ActionSheet
        visible={member !== undefined}
        title={`${member?.user?.displayName ?? ""} · ${t("rooms.reactTo")}`}
        actions={[
          ...ROOM_REACTIONS.map((item) => ({
            key: item.key,
            label: `${item.emoji} ${t(`rooms.reactions.${item.key}`)}`,
            onPress: () => react.mutate({ reaction: item.reaction, toUserId: member?.user?.id }),
          })),
          ...(isHost && member?.user
            ? [
                {
                  key: "remove",
                  label: t("rooms.removeMember"),
                  destructive: true,
                  onPress: () => member.user && removeMember.mutate(member.user.id),
                },
              ]
            : []),
        ]}
        onClose={() => setMember(undefined)}
      />
      <ActionSheet
        visible={sheet === "report"}
        title={t("mobile:school.report.title")}
        actions={REPORT_CATEGORIES.map(([name, category]) => ({
          key: name,
          label: t(`mobile:school.report.categories.${name}`),
          onPress: () => void report(category),
        }))}
        onClose={() => setSheet(undefined)}
      />
      <RoomSettingsSheet
        room={room}
        visible={sheet === "settings"}
        onClose={() => setSheet(undefined)}
      />
      <InviteSheet room={room} visible={sheet === "invite"} onClose={() => setSheet(undefined)} />
    </Page>
  );
}

function Chip({ children }: { children: string }) {
  return (
    <Text className="overflow-hidden rounded-full bg-surface-2 px-2.5 py-1 text-xs font-black text-ink-soft">
      {children}
    </Text>
  );
}
