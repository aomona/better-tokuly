import { timestampFromMs } from "@bufbuild/protobuf/wkt";
import { useQueryClient } from "@tanstack/react-query";
import { common, live, type video } from "@tokuly/api";
import { DEFAULT_TIME_ZONE } from "@tokuly/core/format";
import {
  DELIVERY_DEFAULTS,
  parseStreamTags,
  STREAM_CATEGORIES,
  STREAM_VISIBILITIES,
  storeStream,
} from "@tokuly/core/live";
import { combine, timeOf, ymd } from "@tokuly/core/plans";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Text, View } from "react-native";
import { Button } from "#/components/button";
import { type Choice, ChoiceRow, SwitchRow } from "#/components/form-rows";
import { EmptyState, Page, Row, Section, Spinner } from "#/components/page";
import { PickerSheet } from "#/components/picker-sheet";
import { TextField } from "#/components/text-field";
import { asAccount } from "#/features/session/as-account";
import { useMe } from "#/features/session/store";
import { webScreenHref } from "#/features/web/handoff";
import { errorMessage } from "#/lib/errors";
import { useMyChannels } from "./data";

const { Visibility } = common;

/** A new stream starts at the next full hour, half an hour out at the soonest. */
function suggestedStart(now = Date.now()): Date {
  return new Date(Math.ceil((now + 30 * 60_000) / 3_600_000) * 3_600_000);
}

/**
 * `/live/studio/new`: what a stream is called and about, who may watch,
 * when it starts and how it is delivered; then its control room. The web's
 * stream form, less what needs its own screens (the thumbnail, the chat
 * settings, a circle as the audience).
 */
export function NewStreamScreen() {
  const { t } = useTranslation(["live", "common"]);
  const channels = useMyChannels();
  const { refetch } = channels;
  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );
  if (channels.isPending) return <Spinner />;
  if (channels.isError && !channels.data)
    return (
      <Page>
        <EmptyState
          emoji="😵"
          title={errorMessage(channels.error)}
          action={<Button onPress={() => void refetch()}>{t("common:actions.retry")}</Button>}
        />
      </Page>
    );
  if (!channels.data?.channels.length)
    return (
      <Page>
        <EmptyState
          emoji="📺"
          title={t("studio.noChannelTitle")}
          body={t("studio.noChannelBody")}
          action={
            <Button
              testID="live-create-channel"
              onPress={() => router.push(webScreenHref("/studio/channels/new"))}
            >
              {t("studio.createChannel")}
            </Button>
          }
        />
      </Page>
    );
  return <StreamForm channels={channels.data.channels} />;
}

function StreamForm({ channels }: { channels: video.Channel[] }) {
  const { t } = useTranslation("live");
  const queryClient = useQueryClient();
  const zone = useMe()?.timeZone || DEFAULT_TIME_ZONE;
  // A stream is made on one of the channels; the first is the account's default one.
  const [channelId, setChannelId] = useState(channels[0]?.summary?.id ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [category, setCategory] = useState(0);
  const [game, setGame] = useState("");
  const [visibility, setVisibility] = useState<common.Visibility>(Visibility.PUBLIC);
  const [scheduled, setScheduled] = useState(false);
  const [start, setStart] = useState(suggestedStart);
  const [picking, setPicking] = useState<"date" | "time" | null>(null);
  const [lowLatency, setLowLatency] = useState<boolean>(DELIVERY_DEFAULTS.lowLatency);
  const [dvrEnabled, setDvr] = useState<boolean>(DELIVERY_DEFAULTS.dvrEnabled);
  const [autoArchive, setAutoArchive] = useState<boolean>(DELIVERY_DEFAULTS.autoArchive);
  const [autoStart, setAutoStart] = useState<boolean>(DELIVERY_DEFAULTS.autoStart);
  const [giftsEnabled, setGifts] = useState<boolean>(DELIVERY_DEFAULTS.giftsEnabled);
  const [busy, setBusy] = useState(false);

  const visibilities: Choice<string>[] = STREAM_VISIBILITIES.filter(
    // A circle needs its own picker; until the screen has one, streams go to the other audiences.
    (entry) => entry.value !== Visibility.CIRCLE,
  ).map((entry) => ({
    value: String(entry.value),
    label: t(`visibility.${entry.key}`),
    hint: t(`visibility.${entry.key}Hint`),
  }));
  const categories: Choice<string>[] = [
    { value: "0", label: t("form.noCategory") },
    ...STREAM_CATEGORIES.map((entry) => ({
      value: String(entry.value),
      label: `${entry.emoji} ${t(`category.${entry.key}`)}`,
    })),
  ];

  const day = ymd(start, zone);
  const time = timeOf(start, zone);
  const canCreate = title.trim() !== "" && !busy;

  const create = async () => {
    setBusy(true);
    try {
      const made = await asAccount((account) =>
        account.api.service(live.LiveStreamService).createStream({
          channelId,
          title: title.trim(),
          description: description.trim(),
          tags: parseStreamTags(tags),
          category: category as video.VideoCategory,
          game: game.trim(),
          visibility,
          scheduledAt: scheduled ? timestampFromMs(start.getTime()) : undefined,
          lowLatency,
          dvrEnabled,
          autoArchive,
          autoStart,
          giftsEnabled,
        }),
      );
      if (!made?.stream?.summary) return;
      storeStream(queryClient, made.stream);
      Alert.alert(t("form.created"));
      router.replace(`/live/studio/${made.stream.summary.shortId}` as never);
    } catch (error) {
      Alert.alert(errorMessage(error, { namespace: "live" }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page testID="stream-form">
      {channels.length > 1 && (
        <Section>
          <ChoiceRow
            testID="form-channel"
            label={t("studio.channelPicker")}
            value={channelId}
            choices={channels.map((entry) => ({
              value: entry.summary?.id ?? "",
              label: entry.summary?.name ?? "",
              hint: `@${entry.summary?.handle ?? ""}`,
            }))}
            onChange={setChannelId}
          />
        </Section>
      )}
      <Section title={t("form.about")}>
        <View className="gap-4 p-4">
          <TextField
            testID="form-title"
            label={t("form.title")}
            value={title}
            maxLength={100}
            placeholder={t("form.titlePlaceholder")}
            onChangeText={setTitle}
          />
          <TextField
            testID="form-description"
            label={t("form.description")}
            value={description}
            maxLength={5000}
            multiline
            onChangeText={setDescription}
          />
          <TextField
            testID="form-tags"
            label={t("form.tags")}
            hint={t("form.tagsHint")}
            value={tags}
            autoCapitalize="none"
            onChangeText={setTags}
          />
          <TextField
            testID="form-game"
            label={t("form.game")}
            value={game}
            maxLength={100}
            placeholder={t("form.gamePlaceholder")}
            onChangeText={setGame}
          />
        </View>
        <ChoiceRow
          testID="form-category"
          label={t("form.category")}
          value={String(category)}
          choices={categories}
          onChange={(value) => setCategory(Number(value))}
        />
      </Section>
      <Section title={t("form.audience")} lead={t("form.audienceLead")}>
        <ChoiceRow
          testID="form-visibility"
          label={t("form.visibility")}
          value={String(visibility)}
          choices={visibilities}
          onChange={(value) => setVisibility(Number(value) as common.Visibility)}
        />
      </Section>
      <Section title={t("form.schedule")} lead={t("form.scheduleLead")}>
        <SwitchRow
          testID="form-scheduled"
          label={t("form.scheduled")}
          hint={t("form.scheduledHint")}
          value={scheduled}
          onChange={setScheduled}
        />
        {scheduled && (
          <>
            <Row
              testID="form-date"
              label={t("form.date")}
              hint={day}
              onPress={() => setPicking("date")}
            />
            <Row
              testID="form-time"
              label={t("form.time")}
              hint={time}
              onPress={() => setPicking("time")}
            />
            <Text className="px-4 py-2 text-xs text-ink-soft">
              {t("form.timeZoneHint", { zone })}
            </Text>
          </>
        )}
        <SwitchRow
          testID="form-auto-start"
          label={t("form.autoStart")}
          hint={t("form.autoStartHint")}
          value={autoStart}
          onChange={setAutoStart}
        />
      </Section>
      <Section title={t("form.delivery")}>
        <SwitchRow
          label={t("form.lowLatency")}
          hint={t("form.lowLatencyHint")}
          value={lowLatency}
          onChange={setLowLatency}
        />
        <SwitchRow
          label={t("form.dvr")}
          hint={t("form.dvrHint")}
          value={dvrEnabled}
          onChange={setDvr}
        />
        <SwitchRow
          label={t("form.autoArchive")}
          hint={t("form.autoArchiveHint")}
          value={autoArchive}
          onChange={setAutoArchive}
        />
        <SwitchRow
          label={t("form.gifts")}
          hint={t("form.giftsHint")}
          value={giftsEnabled}
          onChange={setGifts}
        />
      </Section>
      <Button
        testID="form-create"
        loading={busy}
        disabled={!canCreate}
        onPress={() => void create()}
      >
        {t(scheduled ? "form.createScheduled" : "form.create")}
      </Button>
      <PickerSheet
        testID="stream"
        visible={picking !== null}
        title={t(picking === "time" ? "form.time" : "form.date")}
        value={start}
        zone={zone}
        mode={picking === "time" ? "time" : "date"}
        minimumDate={new Date()}
        maximumDate={new Date(Date.now() + 365 * 86_400_000)}
        confirmLabel={t("common:actions.ok")}
        onSelect={(picked) => {
          const next =
            picking === "time"
              ? combine(day, timeOf(picked, zone), zone)
              : combine(ymd(picked, zone), time, zone);
          if (next) setStart(next);
        }}
        onClose={() => setPicking(null)}
      />
    </Page>
  );
}
