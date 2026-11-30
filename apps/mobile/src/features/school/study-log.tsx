import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fromDate, school, toDate } from "@tokuly/api";
import {
  endedSessions,
  fromLocalInput,
  momentLabel,
  refreshSchool,
  type SessionTimes,
  schoolQueries,
  sessionTimesCheck,
  sourceKey,
  studyTime,
  toLocalInput,
} from "@tokuly/core/school";
import { PenLine } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { Button } from "#/components/button";
import { EmptyState, ErrorNote, Spinner } from "#/components/page";
import { PickerSheet } from "#/components/picker-sheet";
import { Sheet } from "#/components/sheet";
import { TextField } from "#/components/text-field";
import { errorMessage } from "#/lib/errors";
import { useTheme } from "#/lib/theme";
import { asAccount, NS, studyClient, useAccountTimeZone } from "./data";
import { Block, SubjectPill } from "./parts";
import { SubjectChoice } from "./subject-choice";

const fail = (error: unknown) => Alert.alert(errorMessage(error, { namespace: NS }));

/** The study log, newest first: a tap edits a session, 「あとから記録」 logs time the timer missed. */
export function StudyLog() {
  const { t, i18n } = useTranslation(NS);
  const { colors } = useTheme();
  const zone = useAccountTimeZone();
  const [logging, setLogging] = useState(false);
  const [editing, setEditing] = useState<school.StudySession>();
  const query = useInfiniteQuery(schoolQueries.sessions(studyClient));
  const sessions = endedSessions(query.data?.pages);

  return (
    <Block
      title={t("log.title")}
      action={
        <Button
          testID="log-add"
          size="sm"
          variant="secondary"
          icon={<PenLine size={16} color={colors.ink} />}
          onPress={() => setLogging(true)}
        >
          {t("log.add")}
        </Button>
      }
    >
      {query.isPending ? (
        <Spinner />
      ) : query.error && !query.data ? (
        <ErrorNote>{errorMessage(query.error, { namespace: NS })}</ErrorNote>
      ) : sessions.length === 0 ? (
        <EmptyState emoji="📖" title={t("log.empty")} body={t("log.emptyBody")} />
      ) : (
        <View testID="study-log" accessibilityLabel={t("log.title")} className="gap-1.5">
          {sessions.map((session) => {
            const started = toDate(session.startedAt);
            const source = sourceKey(session.source);
            return (
              <Pressable
                key={session.id}
                testID={`log-${session.id}`}
                accessibilityRole="button"
                onPress={() => setEditing(session)}
                className="flex-row items-center gap-3 rounded-2xl bg-surface-2 px-3 py-2.5 active:bg-surface-3"
              >
                <View className="flex-1 gap-0.5">
                  <View className="flex-row flex-wrap items-center gap-1.5">
                    <SubjectPill subject={session.subject} />
                    <Text
                      className={`overflow-hidden rounded-full px-2 py-0.5 text-[11px] font-black text-ink-soft ${source === "manual" ? "border-2 border-dashed border-ink-faint" : "bg-surface-3"}`}
                    >
                      {t(`log.source.${source}`)}
                    </Text>
                    {session.cheerCount > 0 && (
                      <Text className="text-xs font-bold text-ink">📣 {session.cheerCount}</Text>
                    )}
                  </View>
                  <Text numberOfLines={1} className="text-xs font-bold text-ink-soft">
                    {started && momentLabel(started, i18n.language, zone)}
                    {session.memo ? ` · ${session.memo}` : ""}
                  </Text>
                </View>
                <Text className="font-black text-ink">
                  {studyTime(session.studiedSeconds, i18n.language)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {query.hasNextPage && (
        <Button
          testID="log-more"
          variant="ghost"
          loading={query.isFetchingNextPage}
          onPress={() => void query.fetchNextPage()}
        >
          {t("common:actions.more")}
        </Button>
      )}
      <Sheet visible={logging} onClose={() => setLogging(false)} testID="log-sheet">
        {logging && <LogForm onDone={() => setLogging(false)} />}
      </Sheet>
      <Sheet
        visible={Boolean(editing)}
        onClose={() => setEditing(undefined)}
        testID="session-sheet"
      >
        {editing && (
          <SessionForm key={editing.id} session={editing} onDone={() => setEditing(undefined)} />
        )}
      </Sheet>
    </Block>
  );
}

/** Logs study time after the fact. It counts in one's own totals, not in the friends' ranking. */
function LogForm({ onDone }: { onDone(): void }) {
  const { t } = useTranslation(NS);
  const queryClient = useQueryClient();
  // Times are entered on the account's clock, like every time of the school area.
  const zone = useAccountTimeZone();
  const [times, setTimes] = useState<SessionTimes>(() => ({
    start: toLocalInput(new Date(Date.now() - 60 * 60_000), zone),
    end: toLocalInput(new Date(), zone),
  }));
  const [subjectId, setSubjectId] = useState("");
  const [memo, setMemo] = useState("");
  const startedAt = fromLocalInput(times.start, zone);
  const endedAt = fromLocalInput(times.end, zone);
  const { valid } = sessionTimesCheck({ ...times, startedAt, endedAt });
  const log = useMutation({
    mutationFn: () =>
      asAccount(() =>
        studyClient().logStudySession({
          startedAt: startedAt && fromDate(startedAt),
          endedAt: endedAt && fromDate(endedAt),
          subjectId,
          memo,
        }),
      ),
    onSuccess: (answer) => {
      if (!answer) return;
      refreshSchool(queryClient, "study");
      Alert.alert(t("log.added"));
      onDone();
    },
    onError: fail,
  });

  return (
    <ScrollView contentContainerClassName="gap-4 pb-4" keyboardShouldPersistTaps="handled">
      <View className="gap-0.5">
        <Text className="text-xl font-black text-ink">{t("log.addTitle")}</Text>
        <Text className="text-sm text-ink-soft">{t("log.addLead")}</Text>
      </View>
      <TimesFields times={times} onChange={setTimes} />
      <SubjectChoice testID="log-subject" value={subjectId} onChange={setSubjectId} />
      <TextField
        testID="log-memo"
        label={t("timer.memo")}
        value={memo}
        maxLength={200}
        placeholder={t("timer.memoPlaceholder")}
        onChangeText={setMemo}
      />
      <Note>{t("log.manualNote")}</Note>
      <Button
        testID="log-save"
        block
        loading={log.isPending}
        disabled={!valid}
        onPress={() => log.mutate()}
      >
        {t("log.addAction")}
      </Button>
    </ScrollView>
  );
}

/**
 * A logged session: change its subject or memo, correct its times, or
 * delete it. A session the server timed can only be made shorter; one
 * logged by hand can be moved freely.
 */
function SessionForm({ session, onDone }: { session: school.StudySession; onDone(): void }) {
  const { t, i18n } = useTranslation(NS);
  const queryClient = useQueryClient();
  const zone = useAccountTimeZone();
  const [original] = useState<SessionTimes>(() => ({
    start: toLocalInput(toDate(session.startedAt) ?? new Date(), zone),
    end: toLocalInput(toDate(session.endedAt) ?? new Date(), zone),
  }));
  const [times, setTimes] = useState(original);
  const [subjectId, setSubjectId] = useState(session.subject?.id ?? "");
  const [memo, setMemo] = useState(session.memo);
  const timed = session.source !== school.SessionSource.MANUAL;
  const startedAt = fromLocalInput(times.start, zone);
  const endedAt = fromLocalInput(times.end, zone);
  const { outside, valid } = sessionTimesCheck(
    { ...times, startedAt, endedAt },
    timed ? original : undefined,
  );
  const timesChanged = times.start !== original.start || times.end !== original.end;

  const done = (answer: unknown) => {
    if (!answer) return;
    refreshSchool(queryClient, "study");
    onDone();
  };
  const save = useMutation({
    mutationFn: () =>
      asAccount(() =>
        studyClient().updateStudySession({
          sessionId: session.id,
          ...(subjectId !== (session.subject?.id ?? "") ? { subjectId } : {}),
          ...(memo !== session.memo ? { memo } : {}),
          // An untouched time keeps its seconds: only what was changed is sent as picked.
          ...(timesChanged
            ? {
                startedAt:
                  times.start === original.start
                    ? session.startedAt
                    : startedAt && fromDate(startedAt),
                endedAt:
                  times.end === original.end ? session.endedAt : endedAt && fromDate(endedAt),
              }
            : {}),
        }),
      ),
    onSuccess: done,
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: () => asAccount(() => studyClient().deleteStudySession({ sessionId: session.id })),
    onSuccess: done,
    onError: fail,
  });
  const confirmRemove = () =>
    Alert.alert(t("log.deleteTitle"), t("log.deleteBody"), [
      { text: t("common:actions.cancel"), style: "cancel" },
      { text: t("common:actions.delete"), style: "destructive", onPress: () => remove.mutate() },
    ]);

  return (
    <ScrollView contentContainerClassName="gap-4 pb-4" keyboardShouldPersistTaps="handled">
      <View className="gap-0.5">
        <Text className="text-xl font-black text-ink">{t("log.editTitle")}</Text>
        <Text className="text-sm text-ink-soft">
          {t(`log.source.${sourceKey(session.source)}`)} ·{" "}
          {studyTime(session.studiedSeconds, i18n.language)}
          {session.cheerCount > 0
            ? ` · ${t("study.cheersCount", { count: session.cheerCount })}`
            : ""}
        </Text>
      </View>
      <SubjectChoice testID="session-subject" value={subjectId} onChange={setSubjectId} />
      <TextField
        testID="session-memo"
        label={t("timer.memo")}
        value={memo}
        maxLength={200}
        onChangeText={setMemo}
      />
      <TimesFields times={times} onChange={setTimes} />
      {outside && <ErrorNote>{t("log.onlyShorter")}</ErrorNote>}
      <Note>{timed ? t("log.timedNote") : t("log.manualNote")}</Note>
      <Button
        testID="session-save"
        block
        loading={save.isPending}
        disabled={!valid || remove.isPending}
        onPress={() => save.mutate()}
      >
        {t("common:actions.save")}
      </Button>
      <Button
        testID="session-delete"
        variant="ghost"
        block
        loading={remove.isPending}
        disabled={save.isPending}
        onPress={confirmRemove}
      >
        {t("common:actions.delete")}
      </Button>
    </ScrollView>
  );
}

/** When a session started and ended, each as a date and a time on the platform's pickers. */
function TimesFields({
  times,
  onChange,
}: {
  times: SessionTimes;
  onChange(times: SessionTimes): void;
}) {
  const { t } = useTranslation(NS);
  return (
    <View className="gap-3">
      <MomentField
        testID="log-start"
        label={t("log.start")}
        value={times.start}
        onChange={(start) => onChange({ ...times, start })}
      />
      <MomentField
        testID="log-end"
        label={t("log.end")}
        value={times.end}
        onChange={(end) => onChange({ ...times, end })}
      />
    </View>
  );
}

/** A moment as `YYYY-MM-DDTHH:MM` on the account's clock: its date and its time, each a tap to change. */
function MomentField({
  testID,
  label,
  value,
  onChange,
}: {
  testID: string;
  label: string;
  value: string;
  onChange(value: string): void;
}) {
  const { t } = useTranslation(NS);
  const zone = useAccountTimeZone();
  const [picking, setPicking] = useState<"date" | "time">();
  const [date = "", time = ""] = value.split("T");
  const picked = (moment: Date) => {
    const [pickedDate = date, pickedTime = time] = toLocalInput(moment, zone).split("T");
    onChange(picking === "date" ? `${pickedDate}T${time}` : `${date}T${pickedTime}`);
  };
  return (
    <View className="gap-1.5">
      <Text className="px-1 text-sm font-bold text-ink-soft">{label}</Text>
      <View className="flex-row gap-2">
        <Chip
          testID={`${testID}-date`}
          label={date.replaceAll("-", "/")}
          onPress={() => setPicking("date")}
        />
        <Chip testID={`${testID}-time`} label={time} onPress={() => setPicking("time")} />
      </View>
      <PickerSheet
        testID={testID}
        visible={picking !== undefined}
        title={label}
        value={fromLocalInput(value, zone) ?? new Date()}
        zone={zone}
        mode={picking ?? "date"}
        minuteInterval={1}
        confirmLabel={t("common:actions.done")}
        onSelect={picked}
        onClose={() => setPicking(undefined)}
      />
    </View>
  );
}

function Chip({ testID, label, onPress }: { testID: string; label: string; onPress(): void }) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      className="rounded-control border-2 border-line bg-surface px-4 py-2.5 active:bg-surface-2"
    >
      <Text className="text-base font-bold text-ink">{label}</Text>
    </Pressable>
  );
}

function Note({ children }: { children: string }) {
  return (
    <Text className="rounded-2xl bg-surface-2 px-4 py-3 text-sm text-ink-soft">{children}</Text>
  );
}
