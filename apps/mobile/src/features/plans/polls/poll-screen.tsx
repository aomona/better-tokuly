import { useMutation, useQueryClient } from "@tanstack/react-query";
import { plans, toDate } from "@tokuly/api";
import {
  answerPoll,
  deadlineText,
  nameOf,
  planKeys,
  slotText,
  takesAnswers,
} from "@tokuly/core/plans";
import { router, Stack } from "expo-router";
import { Crown, MoreHorizontal, PartyPopper, UserMinus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, Share, Text, View } from "react-native";
import { ActionSheet, type SheetAction } from "#/components/action-sheet";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { IconButton } from "#/components/icon-button";
import { EmptyState, Page, Spinner } from "#/components/page";
import { FriendPicker } from "#/features/friends/friend-picker";
import { useNow } from "#/features/map/clock";
import { useMe } from "#/features/session/store";
import { webLink } from "#/lib/config";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { asPollViewer, showPlanError } from "../actions";
import { usePlanZone, usePoll } from "../data";
import { AnswerPanel } from "./answer-panel";
import { EditPollSheet, FinalizeSheet } from "./manage";
import { PollStatusChip } from "./poll-card";
import { ResultsGrid } from "./results-grid";

/**
 * A date poll (`/plans/polls/<id or short id>`): the best day so far, the
 * viewer's ○△×, everyone's answers and who is in it. Its creator decides
 * the day (and the poll becomes a plan), edits it, invites friends and
 * takes people out.
 */
export function PollScreen({ pollId }: { pollId: string }) {
  const { t } = useTranslation("plans");
  const { data: poll, isPending, isError } = usePoll(pollId);

  if (isPending) return <Spinner />;
  if (isError || !poll) {
    return (
      <Page testID="poll-missing">
        <EmptyState
          emoji="🫥"
          title={t("poll.notFound")}
          body={t("poll.notFoundBody")}
          action={<Button onPress={() => router.replace("/plans")}>{t("plan.backToPlans")}</Button>}
        />
      </Page>
    );
  }
  return <LoadedPoll poll={poll} />;
}

function LoadedPoll({ poll }: { poll: plans.Poll }) {
  const { t, i18n } = useTranslation(["plans", "mobile", "common"]);
  const { colors } = useTheme();
  const zone = usePlanZone();
  const queryClient = useQueryClient();
  const now = useNow(30_000);
  const myId = useMe()?.user?.id ?? "";
  const [menu, setMenu] = useState(false);
  const [sheet, setSheet] = useState<"finalize" | "edit" | "invite" | null>(null);

  const open = takesAnswers(poll, now);
  const finalized = poll.status === plans.PollStatus.FINALIZED;
  const deadline = toDate(poll.deadline);
  const best = poll.slots.find((slot) => slot.id === poll.bestSlotId);
  const final = poll.slots.find((slot) => slot.id === poll.finalSlotId);
  const webPage = `/plans/polls/${poll.shortId || poll.id}`;

  const answered = <A extends { poll?: plans.Poll }>(request: Promise<A>) =>
    answerPoll(queryClient, poll, request);
  const gone = () => {
    queryClient.removeQueries({ queryKey: planKeys.poll(poll.id) });
    queryClient.removeQueries({ queryKey: planKeys.poll(poll.shortId) });
    void queryClient.invalidateQueries({ queryKey: planKeys.polls });
    if (router.canGoBack()) router.back();
    else router.replace("/plans");
  };
  const close = useMutation({
    mutationFn: () => asPollViewer((service) => answered(service.closePoll({ pollId: poll.id }))),
    onError: showPlanError,
  });
  const reopen = useMutation({
    mutationFn: () => asPollViewer((service) => answered(service.reopenPoll({ pollId: poll.id }))),
    onError: showPlanError,
  });
  const remind = useMutation({
    mutationFn: () =>
      asPollViewer((service) => service.remindPollParticipants({ pollId: poll.id })),
    onSuccess: (response) => {
      if (!response) return;
      Alert.alert(
        response.remindedCount > 0
          ? t("plans:poll.reminded", { count: response.remindedCount })
          : t("plans:poll.remindedNone"),
      );
    },
    onError: showPlanError,
  });
  const leave = useMutation({
    mutationFn: () => asPollViewer((service) => service.leavePoll({ pollId: poll.id })),
    onSuccess: (response) => response && gone(),
    onError: showPlanError,
  });
  const invite = useMutation({
    mutationFn: (userIds: string[]) =>
      asPollViewer((service) => answered(service.inviteToPoll({ pollId: poll.id, userIds }))),
    onSuccess: (response) => {
      if (!response) return;
      setSheet(null);
      Alert.alert(
        response.invitedCount > 0
          ? t("plans:people.invited", { count: response.invitedCount })
          : t("plans:people.invitedNone"),
      );
    },
    onError: showPlanError,
  });
  const remove = useMutation({
    mutationFn: (userId: string) =>
      asPollViewer((service) =>
        answered(service.removePollParticipant({ pollId: poll.id, userId })),
      ),
    onError: showPlanError,
  });
  const destroy = useMutation({
    mutationFn: () => asPollViewer((service) => service.deletePoll({ pollId: poll.id })),
    onSuccess: (response) => response && gone(),
    onError: showPlanError,
  });

  const confirm = (title: string, body: string, label: string, run: () => void) =>
    Alert.alert(title, body, [
      { text: t("common:actions.cancel"), style: "cancel" },
      { text: label, style: "destructive", onPress: run },
    ]);
  const share = () => {
    const url = webLink(webPage);
    void Share.share({ url, message: `${poll.title}\n${url}` });
  };
  const status = poll.status;
  const actions: SheetAction[] = [
    { key: "share", label: t("mobile:plans.sharePoll"), onPress: share },
    ...(poll.mine && status === plans.PollStatus.OPEN
      ? [
          { key: "invite", label: t("plans:poll.menu.invite"), onPress: () => setSheet("invite") },
          { key: "remind", label: t("plans:poll.menu.remind"), onPress: () => remind.mutate() },
          { key: "edit", label: t("plans:poll.menu.edit"), onPress: () => setSheet("edit") },
          { key: "close", label: t("plans:poll.menu.close"), onPress: () => close.mutate() },
        ]
      : []),
    ...(poll.mine && status === plans.PollStatus.CLOSED
      ? [{ key: "reopen", label: t("plans:poll.menu.reopen"), onPress: () => reopen.mutate() }]
      : []),
    poll.mine
      ? {
          key: "delete",
          label: t("plans:poll.menu.delete"),
          destructive: true,
          onPress: () =>
            confirm(
              t("plans:poll.deleteTitle"),
              t("plans:poll.deleteBody"),
              t("plans:poll.menu.delete"),
              () => destroy.mutate(),
            ),
        }
      : {
          key: "leave",
          label: t("plans:poll.menu.leave"),
          destructive: true,
          onPress: () =>
            confirm(
              t("plans:poll.leaveTitle"),
              t("plans:poll.leaveBody"),
              t("plans:poll.menu.leave"),
              () => leave.mutate(),
            ),
        },
  ];

  return (
    <Page testID="poll-screen">
      <Stack.Screen
        options={{
          title: poll.title,
          headerRight: () => (
            <IconButton
              testID="poll-menu"
              label={t("plans:poll.menu.label")}
              icon={<MoreHorizontal size={22} color={colors.ink} />}
              onPress={() => setMenu(true)}
            />
          ),
        }}
      />
      <View className="gap-3 rounded-card bg-surface p-4" style={sticker(colors)}>
        <View className="flex-row items-start gap-3">
          <View className="size-16 items-center justify-center rounded-2xl border-2 border-ink bg-sky">
            <Text className="text-4xl leading-[52px]">🗳️</Text>
          </View>
          <View className="flex-1 gap-1.5">
            <Text testID="poll-title" className="text-2xl font-black leading-8 text-ink">
              {poll.title}
            </Text>
            <View className="flex-row flex-wrap items-center gap-1.5">
              <PollStatusChip poll={poll} />
              <Text testID="poll-answered" className="text-sm font-bold text-ink-soft">
                {t("plans:poll.answered", {
                  answered: poll.answeredCount,
                  total: poll.participantCount,
                })}
              </Text>
            </View>
          </View>
        </View>
        {poll.description ? <Text className="leading-6 text-ink">{poll.description}</Text> : null}
        <View className="flex-row items-center gap-2">
          <Avatar user={poll.creator} size="xs" />
          <Text className="text-sm font-bold text-ink-faint">
            {t("plans:poll.by", { name: nameOf(poll.creator) })}
          </Text>
        </View>
        {deadline && !finalized && (
          <Text className="text-sm font-bold text-ink-soft">
            ⏰ {t("plans:poll.deadline", { time: deadlineText(deadline, i18n.language, zone) })}
          </Text>
        )}
        {final ? (
          <View testID="poll-final" className="gap-1 rounded-2xl border-2 border-ink bg-lime p-4">
            <Text className="text-sm font-black" style={{ color: INK_ON_BRIGHT }}>
              🎉 {t("plans:poll.finalTitle")}
            </Text>
            <Text className="text-xl font-black" style={{ color: INK_ON_BRIGHT }}>
              {slotText(final, i18n.language, zone)}
            </Text>
            {poll.planId ? (
              <View className="pt-2">
                <Button
                  testID="poll-open-plan"
                  variant="secondary"
                  size="sm"
                  onPress={() => router.push(`/plans/${poll.planId}`)}
                >
                  {t("plans:poll.openPlan")}
                </Button>
              </View>
            ) : null}
          </View>
        ) : best ? (
          <View testID="poll-best" className="gap-0.5 rounded-2xl border-2 border-ink bg-sun p-4">
            <View className="flex-row items-center gap-1">
              <Crown size={14} color={INK_ON_BRIGHT} />
              <Text className="text-sm font-black" style={{ color: INK_ON_BRIGHT }}>
                {t("plans:poll.bestTitle")}
              </Text>
            </View>
            <Text className="text-xl font-black" style={{ color: INK_ON_BRIGHT }}>
              {slotText(best, i18n.language, zone)}
            </Text>
            <Text className="text-sm font-bold" style={{ color: INK_ON_BRIGHT }}>
              ○{best.yesCount} △{best.maybeCount} ×{best.noCount}
            </Text>
          </View>
        ) : (
          <Text className="rounded-2xl bg-surface-2 px-4 py-3 text-sm font-bold text-ink-soft">
            {t("plans:poll.noAnswersYet")}
          </Text>
        )}
        {poll.mine && !finalized && (
          <Button
            testID="poll-finalize-open"
            variant="lime"
            block
            icon={<PartyPopper size={18} color={INK_ON_BRIGHT} />}
            disabled={poll.answeredCount === 0}
            onPress={() => setSheet("finalize")}
          >
            {t("plans:poll.finalize")}
          </Button>
        )}
      </View>

      <AnswerPanel key={poll.id} poll={poll} open={open} zone={zone} />
      <ResultsGrid poll={poll} zone={zone} />

      <View className="gap-2">
        <Text className="px-1 text-base font-black text-ink">
          {t("plans:poll.people", { count: poll.participants.length })}
        </Text>
        <View className="rounded-card bg-surface p-1.5">
          {poll.participants.map((participant) => (
            <View
              key={participant.user?.id}
              className="flex-row items-center gap-3 rounded-2xl px-2 py-1.5"
            >
              <Avatar user={participant.user} size="sm" />
              <View className="flex-1">
                <Text numberOfLines={1} className="font-bold text-ink">
                  {nameOf(participant.user)}
                </Text>
                <Text className="text-sm text-ink-soft">
                  {participant.comment
                    ? `「${participant.comment}」`
                    : participant.answers.length > 0
                      ? t("plans:poll.didAnswer")
                      : t("plans:poll.notAnswered")}
                </Text>
              </View>
              {poll.mine && participant.user && participant.user.id !== myId && (
                <Pressable
                  testID={`poll-remove-${participant.user.handle}`}
                  accessibilityRole="button"
                  accessibilityLabel={t("plans:people.removeFrom", {
                    name: nameOf(participant.user),
                  })}
                  onPress={() => {
                    const user = participant.user;
                    if (!user) return;
                    confirm(
                      t("plans:people.removeTitle", { name: nameOf(user) }),
                      t("plans:poll.removeBody"),
                      t("plans:people.remove"),
                      () => remove.mutate(user.id),
                    );
                  }}
                  className="size-10 items-center justify-center rounded-full active:bg-surface-2"
                >
                  <UserMinus size={18} color={colors["ink-soft"]} />
                </Pressable>
              )}
            </View>
          ))}
        </View>
      </View>

      {sheet === "finalize" && <FinalizeSheet poll={poll} onClose={() => setSheet(null)} />}
      {sheet === "edit" && <EditPollSheet poll={poll} onClose={() => setSheet(null)} />}
      <FriendPicker
        testID="poll-invite"
        visible={sheet === "invite"}
        title={t("plans:poll.inviteTitle")}
        initial={[]}
        taken={poll.participants.flatMap((participant) =>
          participant.user ? [participant.user.id] : [],
        )}
        confirmLabel={t("plans:people.inviteConfirm")}
        busy={invite.isPending}
        onConfirm={(users) =>
          users.length > 0 ? invite.mutate(users.map((user) => user.id)) : setSheet(null)
        }
        onClose={() => setSheet(null)}
      />

      <ActionSheet
        visible={menu}
        title={poll.title}
        actions={actions}
        onClose={() => setMenu(false)}
      />
    </Page>
  );
}
