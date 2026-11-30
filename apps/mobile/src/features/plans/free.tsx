import type { common } from "@tokuly/api";
import { plans } from "@tokuly/api";
import { freeBadge, freeExpiry, freeWhen, hasFreeEnded, isFreeRunning } from "@tokuly/core/plans";
import { router } from "expo-router";
import { Check, Plus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { Sheet } from "#/components/sheet";
import { TextField } from "#/components/text-field";
import { conversationClient } from "#/features/chat/data";
import { FriendPicker } from "#/features/friends/friend-picker";
import { useNow } from "#/features/map/clock";
import { errorMessage } from "#/lib/errors";
import { useTheme } from "#/lib/theme";
import { useAnswerFree, useEndFree, useFreeBoard, usePlanZone, useSetFree } from "./data";

const WINDOWS = [
  { key: "now", window: plans.FreeWindow.NOW },
  { key: "today", window: plans.FreeWindow.TODAY },
  { key: "tonight", window: plans.FreeWindow.TONIGHT },
  { key: "weekend", window: plans.FreeWindow.WEEKEND },
] as const;

/**
 * Who is free right now (ひま), as a row of faces that scrolls sideways: the
 * person's own tile first ("ひま！" says so), then every friend whose status
 * they may see, each with an "あそぼ！" that answers in one tap. Statuses drop
 * the moment they run out.
 */
export function FreeStrip() {
  const { t, i18n } = useTranslation("plans");
  const { colors } = useTheme();
  const zone = usePlanZone();
  const now = useNow(15_000);
  const board = useFreeBoard();
  const answer = useAnswerFree();
  const [setting, setSetting] = useState(false);
  const [answered, setAnswered] = useState<plans.FreeStatus | null>(null);
  const statuses = board.statuses.filter((status) => status.user && !hasFreeEnded(status, now));
  const mine = board.mine && !hasFreeEnded(board.mine, now) ? board.mine : undefined;

  return (
    <View testID="free-strip" className="gap-2">
      <Text className="px-1 text-base font-black text-ink">
        {t("free.strip.title")}
        {statuses.length > 0 ? ` ${statuses.length}` : ""}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-3"
      >
        <Pressable
          testID={mine ? "free-mine" : "free-set"}
          accessibilityRole="button"
          onPress={() => setSetting(true)}
          className={`h-40 w-28 items-center justify-center gap-1.5 rounded-card p-3 ${mine ? "bg-lime" : "bg-surface"}`}
        >
          {mine ? (
            <>
              <Text className="text-base font-black text-[#17122b]">{t("free.strip.mine")}</Text>
              <Text numberOfLines={3} className="text-center text-xs font-bold text-[#17122b]">
                {mine.note || freeExpiry(i18n, mine, now)}
              </Text>
              {mine.answerCount > 0 && (
                <Text className="rounded-full bg-pink px-2 py-0.5 text-xs font-black text-white">
                  {t("free.strip.answers", { count: mine.answerCount })}
                </Text>
              )}
            </>
          ) : (
            <>
              <View className="size-12 items-center justify-center rounded-2xl border-2 border-dashed border-ink-faint">
                <Plus size={24} color={colors["ink-soft"]} />
              </View>
              <Text className="text-lg font-black text-ink">{t("free.strip.set")}</Text>
              <Text className="text-center text-xs font-bold text-ink-soft">
                {t("free.strip.setHint")}
              </Text>
            </>
          )}
        </Pressable>
        {statuses.map((status) => (
          <View
            key={status.user?.id}
            testID={`free-friend-${status.user?.handle}`}
            className="h-40 w-28 items-center gap-1 rounded-card bg-surface p-3"
          >
            <Avatar user={status.user} size="md" />
            <Text numberOfLines={1} className="text-sm font-black text-ink">
              {status.user?.displayName || status.user?.handle}
            </Text>
            <Text
              numberOfLines={1}
              className={`rounded-full px-2 text-[11px] font-black ${isFreeRunning(status, now) ? "bg-lime text-[#17122b]" : "text-ink-soft"}`}
            >
              {freeBadge(i18n, status, zone, now)}
            </Text>
            <Pressable
              testID={`free-asobo-${status.user?.handle}`}
              accessibilityRole="button"
              disabled={status.answeredByMe || answer.isPending}
              onPress={() => answer.mutate(status, { onSuccess: () => setAnswered(status) })}
              className={`mt-auto flex-row items-center gap-1 rounded-full px-3 py-1.5 ${status.answeredByMe ? "bg-surface-2" : "bg-brand"}`}
            >
              {status.answeredByMe && <Check size={14} color={colors["ink-soft"]} />}
              <Text
                className={`text-xs font-black ${status.answeredByMe ? "text-ink-soft" : "text-on-brand"}`}
              >
                {status.answeredByMe ? t("free.asoboSent") : t("free.asobo")}
              </Text>
            </Pressable>
          </View>
        ))}
      </ScrollView>
      {!board.isPending && statuses.length === 0 && (
        <Text className="px-1 text-xs font-bold text-ink-soft">{t("free.emptyBody")}</Text>
      )}
      {/* Mounted while open, so its fields start from the status as it is now. */}
      {setting && <SetFreeSheet visible current={mine} onClose={() => setSetting(false)} />}
      <AnsweredSheet status={answered} onClose={() => setAnswered(null)} />
    </View>
  );
}

/**
 * "ひま！": a tap on when says so. The note and who sees it come first and
 * are optional; a status ends by itself at the end of its window.
 */
function SetFreeSheet({
  visible,
  current,
  onClose,
}: {
  visible: boolean;
  current: plans.FreeStatus | undefined;
  onClose(): void;
}) {
  const { t } = useTranslation("plans");
  const set = useSetFree();
  const end = useEndFree();
  const [note, setNote] = useState(current?.note ?? "");
  const [audience, setAudience] = useState(current?.audience || plans.FreeAudience.FRIENDS);
  const [chosen, setChosen] = useState<common.UserSummary[]>(current?.chosen ?? []);
  const [picking, setPicking] = useState(false);
  const needsPeople = audience === plans.FreeAudience.CHOSEN && chosen.length === 0;
  const publish = (window: plans.FreeWindow) =>
    set.mutate(
      {
        window,
        note,
        audience,
        chosenUserIds: audience === plans.FreeAudience.CHOSEN ? chosen.map((user) => user.id) : [],
      },
      { onSuccess: onClose },
    );
  return (
    <Sheet visible={visible} onClose={onClose} testID="free-sheet">
      <View className="gap-3 px-2 pt-1">
        <Text className="text-lg font-black text-ink">
          {current ? t("free.sheet.editTitle") : t("free.sheet.title")}
        </Text>
        <Text className="text-sm text-ink-soft">{t("free.sheet.lead")}</Text>
        <TextField
          testID="free-note"
          label={t("free.sheet.note")}
          placeholder={t("free.sheet.notePlaceholder")}
          value={note}
          onChangeText={setNote}
          maxLength={60}
        />
        <Text className="text-sm font-bold text-ink-soft">{t("free.sheet.audience")}</Text>
        <View className="flex-row flex-wrap gap-2">
          {(
            [
              [plans.FreeAudience.FRIENDS, t("free.audience.friends")],
              [plans.FreeAudience.BEST_FRIENDS, t("free.audience.best")],
              [
                plans.FreeAudience.CHOSEN,
                chosen.length > 0
                  ? t("free.audience.chosenCount", { count: chosen.length })
                  : t("free.audience.chosen"),
              ],
            ] as const
          ).map(([value, label]) => (
            <Pressable
              key={value}
              testID={`free-audience-${value}`}
              accessibilityRole="radio"
              accessibilityState={{ selected: audience === value }}
              onPress={() => {
                setAudience(value);
                if (value === plans.FreeAudience.CHOSEN) setPicking(true);
              }}
              className={`rounded-full px-3 py-2 ${audience === value ? "bg-brand" : "bg-surface-2"}`}
            >
              <Text
                className={`text-sm font-black ${audience === value ? "text-on-brand" : "text-ink"}`}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
        {needsPeople && (
          <Text className="text-xs font-bold text-danger">{t("free.sheet.needPeople")}</Text>
        )}
        <Text className="text-sm font-bold text-ink-soft">{t("free.sheet.when")}</Text>
        <View className="gap-2">
          {WINDOWS.map(({ key, window }) => (
            <Pressable
              key={key}
              testID={`free-window-${key}`}
              accessibilityRole="button"
              disabled={set.isPending || needsPeople}
              onPress={() => publish(window)}
              className={`flex-row items-center justify-between rounded-2xl bg-surface-2 px-4 py-3 ${needsPeople ? "opacity-40" : ""}`}
            >
              <Text className="text-base font-black text-ink">{t(`free.window.${key}`)}</Text>
              <Text className="text-xs font-bold text-ink-soft">{t(`free.windowHint.${key}`)}</Text>
            </Pressable>
          ))}
        </View>
        {current ? (
          <Button
            testID="free-end"
            variant="secondary"
            loading={end.isPending}
            onPress={() => end.mutate(undefined, { onSuccess: onClose })}
          >
            {t("free.mine.end")}
          </Button>
        ) : (
          <Text className="text-xs text-ink-soft">{t("free.sheet.expires")}</Text>
        )}
      </View>
      <FriendPicker
        testID="plan-friend"
        visible={picking}
        title={t("free.sheet.chooseTitle")}
        initial={chosen}
        confirmLabel={t("free.sheet.choose")}
        onConfirm={(users) => {
          setChosen(users);
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
    </Sheet>
  );
}

/** After "あそぼ！": the friend's window, and the ways on: a chat or a plan for the two. */
function AnsweredSheet({ status, onClose }: { status: plans.FreeStatus | null; onClose(): void }) {
  const { t, i18n } = useTranslation("plans");
  const zone = usePlanZone();
  const now = useNow(15_000);
  const [opening, setOpening] = useState(false);
  const user = status?.user;
  const chat = async () => {
    if (!user) return;
    setOpening(true);
    try {
      const { conversation } = await conversationClient().openDirect({ userId: user.id });
      onClose();
      if (conversation) router.push(`/chat/${conversation.id}`);
    } catch (error) {
      Alert.alert(errorMessage(error));
    } finally {
      setOpening(false);
    }
  };
  return (
    <Sheet visible={status !== null} onClose={onClose} testID="free-answered">
      {status && user ? (
        <View className="items-center gap-2 px-2 pt-1">
          <Avatar user={user} size="lg" />
          <Text className="text-center text-base font-black text-ink">
            {t("free.sent", { name: user.displayName || user.handle })}
          </Text>
          <Text className="text-lg font-black text-ink">{freeWhen(i18n, status, zone, now)}</Text>
          <Text className="text-sm font-bold text-ink-soft">
            ⏳ {freeExpiry(i18n, status, now)}
          </Text>
          <View className="w-full gap-2 pt-2">
            <Button
              testID="free-make-plan"
              block
              onPress={() => {
                onClose();
                router.push(`/plans/new?invite=${user.id}&handle=${user.handle}`);
              }}
            >
              {t("free.friend.plan")}
            </Button>
            <Button
              testID="free-chat"
              variant="secondary"
              block
              loading={opening}
              onPress={() => void chat()}
            >
              {t("free.friend.chat")}
            </Button>
          </View>
        </View>
      ) : null}
    </Sheet>
  );
}
