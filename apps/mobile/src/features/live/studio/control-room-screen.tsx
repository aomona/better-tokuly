import { useQueryClient } from "@tanstack/react-query";
import { live } from "@tokuly/api";
import { liveKeys, STREAM_END_REASON_KEYS, storeStream } from "@tokuly/core/live";
import { useKeepAwake } from "expo-keep-awake";
import { router } from "expo-router";
import { ExternalLink, Wifi, WifiOff } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "#/components/button";
import { EmptyState, Section, Spinner } from "#/components/page";
import { Tabs } from "#/components/tabs";
import { asAccount } from "#/features/session/as-account";
import { errorMessage } from "#/lib/errors";
import { LiveChat } from "../chat-panel";
import { type streamClient, useStream } from "../data";
import { useLiveRoom } from "../room";
import { closeBroadcast, useBroadcast } from "./broadcast";
import { BroadcastPanel } from "./broadcast-panel";

const { StreamStatus } = live;

type Pane = "stream" | "chat";

/** `/live/studio/<id>`: the streamer's control room for one stream of theirs. */
export function ControlRoomScreen({ streamId }: { streamId: string }) {
  const { t } = useTranslation("live");
  const query = useStream(streamId);
  if (query.isPending)
    return (
      <SafeAreaView className="flex-1 justify-center bg-bg">
        <Spinner />
      </SafeAreaView>
    );
  if (!query.data?.viewer?.isOwner)
    return (
      <SafeAreaView testID="control-not-yours" className="flex-1 justify-center gap-4 bg-bg px-6">
        <EmptyState emoji="🎛️" title={t("studio.notYours")} />
        <Button variant="secondary" onPress={() => router.replace("/live")}>
          {t("notFound.action")}
        </Button>
      </SafeAreaView>
    );
  return <ControlRoom key={query.data.summary?.id} stream={query.data} />;
}

/** Keeps the screen on while it is mounted: the picture goes out only while the phone is awake. */
function KeepScreenOn() {
  useKeepAwake();
  return null;
}

function ControlRoom({ stream }: { stream: live.Stream }) {
  const { t } = useTranslation("live");
  const [pane, setPane] = useState<Pane>("stream");
  const phase = useBroadcast((state) => state.phase);
  useLiveRoom(stream);
  // Leaving the control room ends the broadcast from this phone.
  useEffect(() => () => void closeBroadcast(), []);
  return (
    <View testID="control-room" className="flex-1 bg-bg">
      {phase !== "idle" && <KeepScreenOn />}
      <View className="px-4 pt-3 pb-2">
        <Tabs
          testID="control-pane"
          items={[
            { value: "stream", label: t("control.panes.stream") },
            { value: "chat", label: t("control.panes.chat") },
          ]}
          value={pane}
          onChange={setPane}
        />
      </View>
      {/* Both panes stay mounted: leaving the stream pane must not stop the camera. */}
      <View className={pane === "stream" ? "flex-1" : "hidden"}>
        <ScrollView contentContainerClassName="gap-4 px-4 pt-2 pb-12">
          <BroadcastColumn stream={stream} />
        </ScrollView>
      </View>
      <View className={pane === "chat" ? "flex-1" : "hidden"}>
        <LiveChat stream={stream} />
      </View>
    </View>
  );
}

/** The state of the stream, what can be done with it, and the camera. */
function BroadcastColumn({ stream }: { stream: live.Stream }) {
  const { t } = useTranslation("live");
  const queryClient = useQueryClient();
  const summary = stream.summary;
  const [busy, setBusy] = useState(false);
  const over = summary?.status === StreamStatus.ENDED;
  // A stream that is over takes no picture: the camera and the microphone go back.
  useEffect(() => {
    if (over) void closeBroadcast();
  }, [over]);
  if (!summary) return null;
  const streamId = summary.id;
  const status = summary.status;
  const ended = status === StreamStatus.ENDED;
  const onAir = status === StreamStatus.LIVE;
  const connected = Boolean(stream.studio?.encoderConnected);
  const autoStart = Boolean(stream.studio?.autoStart);
  const endReason = stream.studio ? STREAM_END_REASON_KEYS[stream.studio.endReason] : undefined;

  /** One request as the account in use; its answer is the stream as it is now. */
  const change = async (
    work: (client: ReturnType<typeof streamClient>) => Promise<{ stream?: live.Stream }>,
    done: string,
  ) => {
    setBusy(true);
    try {
      const answer = await asAccount((account) =>
        work(account.api.service(live.LiveStreamService)),
      );
      if (!answer) return;
      storeStream(queryClient, answer.stream);
      Alert.alert(done);
    } catch (error) {
      Alert.alert(errorMessage(error, { namespace: "live" }));
    } finally {
      setBusy(false);
    }
  };

  const confirm = (title: string, body: string, action: string, run: () => void) =>
    Alert.alert(title, body, [
      { text: t("common:actions.cancel"), style: "cancel" },
      { text: action, style: "destructive", onPress: run },
    ]);

  const remove = () =>
    confirm(t("control.deleteTitle"), t("control.deleteBody"), t("control.delete"), () => {
      void (async () => {
        setBusy(true);
        try {
          const done = await asAccount((account) =>
            account.api.service(live.LiveStreamService).deleteStream({ streamId }),
          );
          if (!done) return;
          queryClient.removeQueries({ queryKey: liveKeys.streams });
          void queryClient.invalidateQueries({ queryKey: liveKeys.lists });
          router.replace("/live");
        } catch (error) {
          Alert.alert(errorMessage(error, { namespace: "live" }));
        } finally {
          setBusy(false);
        }
      })();
    });

  return (
    <>
      <Section
        title={t(ended ? "control.overTitle" : onAir ? "control.onAirTitle" : "control.readyTitle")}
        lead={
          ended
            ? endReason && t(`endReason.${endReason}`)
            : onAir
              ? t("control.onAirLead")
              : connected
                ? t(autoStart ? "control.startingLead" : "control.previewLead")
                : t("control.readyLeadPhone")
        }
      >
        <View className="gap-3 p-4">
          {!ended && (
            <View
              testID="encoder-state"
              className={`flex-row items-center gap-2 rounded-2xl px-3 py-2 ${connected ? "bg-lime" : "bg-surface-2"}`}
            >
              {connected ? (
                <Wifi size={16} color="#17122b" />
              ) : (
                <WifiOff size={16} color="#8b86a8" />
              )}
              <Text
                className={`text-sm font-bold ${connected ? "text-[#17122b]" : "text-ink-soft"}`}
              >
                {connected
                  ? t("control.encoderConnected", {
                      protocol: (stream.studio?.encoderProtocol || "").toUpperCase(),
                    })
                  : t("control.encoderWaiting")}
              </Text>
            </View>
          )}
          <View className="flex-row flex-wrap gap-2">
            {status === StreamStatus.UPCOMING && connected && !autoStart && (
              <Button
                testID="control-go-live"
                disabled={busy}
                onPress={() =>
                  void change((client) => client.startStream({ streamId }), t("control.started"))
                }
              >
                {t("control.goLive")}
              </Button>
            )}
            {onAir && (
              <Button
                testID="control-end"
                variant="danger"
                disabled={busy}
                onPress={() =>
                  confirm(
                    t("control.endTitle"),
                    t(stream.autoArchive ? "control.endBodyArchive" : "control.endBody"),
                    t("control.end"),
                    () =>
                      void change((client) => client.endStream({ streamId }), t("control.ended")),
                  )
                }
              >
                {t("control.end")}
              </Button>
            )}
            {status === StreamStatus.UPCOMING && (
              <Button
                testID="control-cancel"
                variant="secondary"
                disabled={busy}
                onPress={() =>
                  confirm(
                    t("control.cancelTitle"),
                    t("control.cancelBody"),
                    t("control.cancel"),
                    () =>
                      void change(
                        (client) => client.endStream({ streamId }),
                        t("control.cancelled"),
                      ),
                  )
                }
              >
                {t("control.cancel")}
              </Button>
            )}
            <Button
              testID="control-open-page"
              variant="secondary"
              icon={<ExternalLink size={16} color="#17122b" />}
              onPress={() => router.push(`/live/${summary.shortId}` as never)}
            >
              {t("control.openPage")}
            </Button>
            {ended && (
              <Button testID="control-delete" variant="ghost" disabled={busy} onPress={remove}>
                {t("control.delete")}
              </Button>
            )}
          </View>
          {ended && stream.studio?.archiveError && (
            <Text className="text-sm font-bold text-danger">{t("archive.failed")}</Text>
          )}
        </View>
      </Section>
      {!ended && <BroadcastPanel streamId={streamId} />}
    </>
  );
}
