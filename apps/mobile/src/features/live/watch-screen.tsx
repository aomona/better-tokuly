import { useQueryClient } from "@tanstack/react-query";
import { common, engagement, live, toMillis } from "@tokuly/api";
import type { Subject } from "@tokuly/core/engagement";
import { compactCount } from "@tokuly/core/engagement";
import { addChatMessages, refreshStream } from "@tokuly/core/live";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useVideoPlayer, type VideoPlayer, VideoView } from "expo-video";
import {
  Bell,
  BellRing,
  ChevronLeft,
  Heart,
  MoreHorizontal,
  Share2,
  Swords,
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  AppState,
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ActionSheet, type SheetAction } from "#/components/action-sheet";
import { Button } from "#/components/button";
import { EmptyState, Spinner } from "#/components/page";
import { useEngagement, useLike } from "#/features/engagement/data";
import { videoClient } from "#/features/video/data";
import { webScreenHref } from "#/features/web/handoff";
import { mediaUrl } from "#/lib/config";
import { errorMessage } from "#/lib/errors";
import { useTheme } from "#/lib/theme";
import { screenFor } from "#/seams/links";
import { ReportSheet } from "./actions";
import { ChatLine } from "./chat-line";
import { LiveChat } from "./chat-panel";
import { chatClient, shareStream, streamClient, useGiftTiers, useStream } from "./data";
import {
  ChannelFace,
  Countdown,
  formatMoment,
  LiveMark,
  StreamCard,
  thumbnailOf,
  ViewerCount,
} from "./parts";
import { LivePlayer } from "./player";
import { useLiveRoom, useWatchingReport } from "./room";

const { StreamStatus, ArchiveStatus } = live;

const openWeb = (path: string) => router.push(webScreenHref(path) as never);

/** A path of the server, on the app's own screen when there is one (a video, a channel), else on the web. */
const openPath = (path: string) => router.push((screenFor(path) ?? webScreenHref(path)) as never);

/** Whether the app is in front: a stream in the background is not watched (nor reported as watched). */
function useInFront(): boolean {
  const [inFront, setInFront] = useState(AppState.currentState !== "background");
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) =>
      setInFront(state !== "background"),
    );
    return () => subscription.remove();
  }, []);
  return inFront;
}

/** `/live/<id>`: a stream with its chat, whether it is scheduled, on air or over. */
export function WatchLiveScreen({ streamId }: { streamId: string }) {
  const { t } = useTranslation("live");
  const query = useStream(streamId);
  if (query.isPending)
    return (
      <SafeAreaView className="flex-1 justify-center bg-bg">
        <Spinner />
      </SafeAreaView>
    );
  if (!query.data)
    return (
      <SafeAreaView testID="live-not-found" className="flex-1 justify-center gap-4 bg-bg px-6">
        <EmptyState emoji="📡" title={t("notFound.title")} body={t("notFound.body")} />
        <Button variant="secondary" onPress={() => router.replace("/live")}>
          {t("notFound.action")}
        </Button>
      </SafeAreaView>
    );
  return <StreamRoom key={query.data.summary?.id} stream={query.data} />;
}

function StreamRoom({ stream }: { stream: live.Stream }) {
  const { t } = useTranslation("live");
  const queryClient = useQueryClient();
  const summary = stream.summary;
  const streamId = summary?.id ?? "";
  const status = summary?.status ?? StreamStatus.UNSPECIFIED;
  const inFront = useInFront();
  const raid = useLiveRoom(stream);
  useWatchingReport(stream, inFront);
  // One player for the archive and the chat replay that follows its position.
  const replay = useArchivePlayback(status === StreamStatus.ENDED ? stream.archiveVideoId : "");

  // The recording becomes a video a little after the end.
  const archivePending =
    status === StreamStatus.ENDED &&
    (stream.archiveStatus === ArchiveStatus.PENDING ||
      stream.archiveStatus === ArchiveStatus.PROCESSING);
  useEffect(() => {
    if (!archivePending) return;
    const timer = setInterval(() => refreshStream(queryClient, streamId), 6000);
    return () => clearInterval(timer);
  }, [archivePending, queryClient, streamId]);

  if (!summary) return null;
  const stage =
    status === StreamStatus.LIVE && stream.playback && inFront ? (
      <LivePlayer
        playback={stream.playback}
        lowLatency={summary.lowLatency}
        poster={thumbnailOf(summary, 640)}
        onSessionLost={() => refreshStream(queryClient, streamId)}
      />
    ) : status === StreamStatus.ENDED ? (
      <EndedStage stream={stream} replay={replay} />
    ) : (
      <UpcomingStage stream={stream} />
    );

  return (
    <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-black" testID="live-room">
      <KeyboardAvoidingView
        className="flex-1 bg-surface"
        // Android draws edge to edge: the window is not resized for the keyboard, so both pad.
        behavior="padding"
      >
        <View className="bg-black">
          {stage}
          <Pressable
            testID="live-back"
            accessibilityRole="button"
            accessibilityLabel={t("back")}
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/live"))}
            className="absolute top-2 left-2 rounded-full bg-black/55 p-1.5"
          >
            <ChevronLeft size={24} color="#ffffff" />
          </Pressable>
        </View>
        {(raid || stream.raidTargetStreamId) && (
          <RaidBanner
            target={raid?.target}
            targetId={raid?.target?.shortId ?? stream.raidTargetStreamId}
            automatic={raid !== null}
          />
        )}
        <StreamInfo stream={stream} />
        {status === StreamStatus.ENDED ? (
          <ChatReplay stream={stream} player={replay.player} />
        ) : (
          <LiveChat stream={stream} />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** A stream that has not started: its picture, when it starts, and "tell me when it does". */
function UpcomingStage({ stream }: { stream: live.Stream }) {
  const { t, i18n } = useTranslation("live");
  const queryClient = useQueryClient();
  const summary = stream.summary;
  const streamId = summary?.id ?? "";
  const scheduledMs = summary?.scheduledAt ? toMillis(summary.scheduledAt) : undefined;
  const poster = summary ? thumbnailOf(summary, 640) : undefined;
  const [reminder, setReminder] = useState(Boolean(stream.viewer?.reminderSet));
  const [busy, setBusy] = useState(false);
  const remind = async (enabled: boolean) => {
    const client = streamClient();
    setReminder(enabled);
    setBusy(true);
    try {
      const answer = await client.setReminder({ streamId, enabled });
      setReminder(answer.enabled);
      Alert.alert(t(answer.enabled ? "upcoming.reminderOn" : "upcoming.reminderOff"));
      refreshStream(queryClient, streamId);
    } catch (error) {
      setReminder(!enabled);
      Alert.alert(errorMessage(error, { namespace: "live" }));
    } finally {
      setBusy(false);
    }
  };
  return (
    <View
      testID="upcoming-stage"
      className="aspect-video w-full items-center justify-center bg-[#17122b]"
    >
      {poster && (
        <Image
          source={poster}
          style={{ position: "absolute", inset: 0, opacity: 0.45 }}
          contentFit="cover"
        />
      )}
      <View className="items-center gap-2 p-4">
        <Text className="rounded-full bg-white/15 px-3 py-1 text-xs font-black text-white">
          {t("upcoming.badge")}
        </Text>
        {scheduledMs !== undefined ? (
          <>
            <Countdown targetMs={scheduledMs} className="text-3xl font-black text-white" />
            <Text className="text-sm font-bold text-white/85">
              {t("upcoming.startsAt", { time: formatMoment(scheduledMs, i18n.language) })}
            </Text>
          </>
        ) : (
          <Text className="text-xl font-black text-white">{t("upcoming.unscheduled")}</Text>
        )}
        {stream.viewer?.isOwner ? (
          <Button
            variant="secondary"
            size="sm"
            onPress={() => router.push(`/live/studio/${summary?.shortId ?? ""}` as never)}
          >
            {t("app.studio")}
          </Button>
        ) : (
          <Button
            testID="live-remind"
            variant={reminder ? "lime" : "secondary"}
            size="sm"
            disabled={busy}
            icon={
              reminder ? <BellRing size={16} color="#17122b" /> : <Bell size={16} color="#17122b" />
            }
            onPress={() => void remind(!reminder)}
          >
            {t(reminder ? "upcoming.reminderSet" : "upcoming.remind")}
          </Button>
        )}
      </View>
    </View>
  );
}

/** A stream that is over: the archive (a video, on the web screen) when there is one. */
function EndedStage({
  stream,
  replay,
}: {
  stream: live.Stream;
  replay: ReturnType<typeof useArchivePlayback>;
}) {
  const { t } = useTranslation("live");
  const summary = stream.summary;
  const poster = summary ? thumbnailOf(summary, 640) : undefined;
  const archive = stream.archiveStatus;
  if (replay.source || replay.loading) {
    return (
      <View testID="archive-player" className="aspect-video w-full bg-black">
        {replay.source && (
          <VideoView
            player={replay.player}
            style={{ flex: 1 }}
            nativeControls
            contentFit="contain"
          />
        )}
        {replay.loading && <ActivityIndicator className="absolute inset-0" color="#ffffff" />}
      </View>
    );
  }
  return (
    <View
      testID="ended-stage"
      className="aspect-video w-full items-center justify-center bg-[#17122b]"
    >
      {poster && (
        <Image
          source={poster}
          style={{ position: "absolute", inset: 0, opacity: 0.3 }}
          contentFit="cover"
        />
      )}
      <View className="items-center gap-2 p-4">
        <Text className="text-lg font-black text-white">{t("ended.title")}</Text>
        {stream.archiveVideoId ? (
          <Button size="sm" onPress={() => openPath(`/watch/${stream.archiveVideoId}`)}>
            {t("app.archive")}
          </Button>
        ) : archive === ArchiveStatus.PENDING || archive === ArchiveStatus.PROCESSING ? (
          <Text className="text-sm font-bold text-white/85">{t("archive.processing")}</Text>
        ) : (
          <Text className="text-sm font-bold text-white/85">{t("ended.noArchive")}</Text>
        )}
      </View>
    </View>
  );
}

/** Resolve the archived video's playback URL and play it on the live screen. */
function useArchivePlayback(videoId: string) {
  const player = useVideoPlayer(null);
  const [source, setSource] = useState<string>();
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    let cancelled = false;
    if (!videoId) {
      setSource(undefined);
      return;
    }
    setLoading(true);
    void videoClient()
      .getVideo({ videoId })
      .then(({ video: item }) => {
        if (cancelled) return;
        const url = mediaUrl(item?.playback?.hlsUrl);
        setSource(url);
        if (url)
          void player.replaceAsync({ uri: url, contentType: "hls" }).then(() => player.play());
      })
      .catch(() => {
        if (!cancelled) setSource(undefined);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
      player.pause();
    };
  }, [videoId, player]);
  return { player, source, loading };
}

const REPLAY_WINDOW_MS = 5 * 60_000;

/** Read-only chat replay, loaded around the archive position and capped in memory. */
function ChatReplay({ stream, player }: { stream: live.Stream; player: VideoPlayer }) {
  const { t } = useTranslation("live");
  const tiers = useGiftTiers().data?.tiers ?? [];
  const streamId = stream.summary?.id ?? "";
  const [position, setPosition] = useState(0);
  const [messages, setMessages] = useState<live.ChatMessage[]>([]);
  // Windows asked for (done or on their way): the position ticks every half second, so a request
  // must outlive the tick that started it.
  const requested = useRef(new Set<number>());
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    const timer = setInterval(() => setPosition(Math.floor(player.currentTime * 1000)), 500);
    return () => clearInterval(timer);
  }, [player]);
  useEffect(() => {
    const index = Math.floor(position / REPLAY_WINDOW_MS);
    for (const window of [index, index + 1]) {
      if (requested.current.has(window)) continue;
      requested.current.add(window);
      const load = async (from: number): Promise<void> => {
        const response = await chatClient().listChatReplay({
          streamId,
          fromOffsetMs: BigInt(from),
          toOffsetMs: BigInt((window + 1) * REPLAY_WINDOW_MS),
        });
        if (!mounted.current) return;
        setMessages((current) => addChatMessages(current, response.messages, 5000));
        const last = response.messages.at(-1);
        if (
          response.truncated &&
          last &&
          Number(last.offsetMs) + 1 < (window + 1) * REPLAY_WINDOW_MS
        )
          await load(Number(last.offsetMs) + 1);
      };
      // A failed window is asked for again on the next tick.
      void load(window * REPLAY_WINDOW_MS).catch(() => requested.current.delete(window));
    }
  }, [position, streamId]);
  const shown = messages
    .filter((message) => Number(message.offsetMs) <= position)
    .slice(-300)
    .reverse();
  return (
    <View testID="chat-replay" className="min-h-0 flex-1 bg-surface">
      <Text className="border-b-2 border-line px-4 py-3 font-black text-ink">
        {t("replay.title")}
      </Text>
      {shown.length ? (
        <FlatList
          inverted
          data={shown}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ChatLine message={item} tiers={tiers} />}
        />
      ) : (
        <View className="flex-1 items-center justify-center">
          <Text className="text-sm font-bold text-ink-soft">{t("replay.emptyTitle")}</Text>
        </View>
      )}
    </View>
  );
}

/** The end of a stream that sent its viewers on: where to, and a ride there unless they stay. */
function RaidBanner({
  target,
  targetId,
  automatic,
}: {
  target: live.StreamSummary | undefined;
  targetId: string;
  /** The raid just happened in front of the viewer: they are taken along unless they stay. */
  automatic: boolean;
}) {
  const { t } = useTranslation("live");
  const loaded = useStream(target ? "" : targetId);
  const summary = target ?? loaded.data?.summary;
  const [left, setLeft] = useState<number | null>(automatic ? 8 : null);
  useEffect(() => {
    if (left === null) return;
    if (left <= 0) {
      router.replace(`/live/${targetId}`);
      return;
    }
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left, targetId]);
  if (!summary) return null;
  return (
    <View testID="raid-banner" className="mx-3 mt-2 gap-2 rounded-2xl bg-brand-soft p-3">
      <View className="flex-row items-center gap-2">
        <Swords size={16} color="#5f3df0" />
        <Text className="text-sm font-black text-brand-strong">
          {t("raid.banner", { name: summary.channel?.name ?? "" })}
        </Text>
      </View>
      <StreamCard summary={summary} width={220} />
      {left !== null && (
        <View className="flex-row items-center justify-between">
          <Text className="text-sm font-bold text-ink-soft">
            {t("raid.moving", { count: left })}
          </Text>
          <Button variant="ghost" size="sm" onPress={() => setLeft(null)}>
            {t("raid.stay")}
          </Button>
        </View>
      )}
    </View>
  );
}

/** A like with the stream's count (pushed live), and a heart that pops when someone else likes. */
function LikeButton({ stream }: { stream: live.Stream }) {
  const { t, i18n } = useTranslation("live");
  const { colors } = useTheme();
  const subject: Subject = { type: common.SubjectType.LIVE_STREAM, id: stream.summary?.id ?? "" };
  const like = useLike(subject);
  const { data: counts } = useEngagement(subject);
  const liked = counts?.viewerReaction?.kind === engagement.ReactionKind.LIKE;
  const count = stream.summary?.likeCount ?? 0n;
  return (
    <Pressable
      testID="live-like"
      accessibilityRole="button"
      accessibilityLabel={t(liked ? "app.unlike" : "app.like")}
      accessibilityState={{ selected: liked }}
      onPress={() => void like(!liked)}
      className={`h-9 flex-row items-center gap-1.5 rounded-full px-3 ${liked ? "bg-pink/15" : "bg-surface-2"}`}
    >
      <Heart
        size={18}
        color={liked ? colors.pink : colors.ink}
        fill={liked ? colors.pink : "transparent"}
      />
      <Text testID="live-like-count" className="text-sm font-black text-ink">
        {compactCount(Number(count), i18n.language)}
      </Text>
    </Pressable>
  );
}

/** The line under the picture: who, what, how many, and what can be done. */
function StreamInfo({ stream }: { stream: live.Stream }) {
  const { t } = useTranslation("live");
  const { colors } = useTheme();
  const [menu, setMenu] = useState(false);
  const [reporting, setReporting] = useState<Subject | null>(null);
  const summary = stream.summary;
  if (!summary) return null;
  const channel = summary.channel;
  const onAir = summary.status === StreamStatus.LIVE;
  const owner = Boolean(stream.viewer?.isOwner);
  const actions: SheetAction[] = [
    ...(owner
      ? [
          {
            key: "studio",
            label: t("app.studio"),
            onPress: () => router.push(`/live/studio/${summary.shortId}` as never),
          },
        ]
      : []),
    ...(stream.viewer?.isModerator
      ? [
          {
            key: "moderation",
            label: t("app.moderation"),
            onPress: () => openWeb("/studio/live/moderation"),
          },
        ]
      : []),
    ...(onAir && stream.dvrEnabled
      ? [
          {
            key: "clip",
            label: t("app.clip"),
            onPress: () => openWeb(`/live/clips/new?stream=${summary.shortId}`),
          },
        ]
      : []),
    { key: "web", label: t("app.openOnWeb"), onPress: () => openWeb(`/live/${summary.shortId}`) },
    ...(owner
      ? []
      : [
          {
            key: "report",
            label: t("app.report.stream"),
            destructive: true,
            onPress: () => setReporting({ type: common.SubjectType.LIVE_STREAM, id: summary.id }),
          },
        ]),
  ];
  return (
    <View className="gap-2 border-b-2 border-line px-3 py-2">
      <View className="flex-row items-center gap-2.5">
        {channel && (
          <Pressable
            testID="live-channel"
            accessibilityRole="button"
            accessibilityLabel={channel.name}
            onPress={() => openPath(`/c/${channel.handle}`)}
          >
            <ChannelFace channel={channel} size="sm" />
          </Pressable>
        )}
        <View className="min-w-0 flex-1">
          <Text testID="live-title" numberOfLines={1} className="text-sm font-black text-ink">
            {summary.title}
          </Text>
          <View className="flex-row items-center gap-2">
            {onAir && <LiveMark />}
            {onAir ? (
              <ViewerCount count={summary.viewerCount} />
            ) : (
              <Text className="text-xs font-bold text-ink-soft">
                {t(summary.status === StreamStatus.ENDED ? "status.ended" : "status.upcoming")}
              </Text>
            )}
            {channel && (
              <Text numberOfLines={1} className="shrink text-xs font-bold text-ink-faint">
                {channel.name}
              </Text>
            )}
          </View>
        </View>
      </View>
      <View className="flex-row items-center gap-1.5">
        <LikeButton stream={stream} />
        <Pressable
          testID="live-share"
          accessibilityRole="button"
          accessibilityLabel={t("app.share")}
          onPress={() => void shareStream(summary).catch(() => {})}
          className="h-9 flex-row items-center gap-1.5 rounded-full bg-surface-2 px-3"
        >
          <Share2 size={18} color={colors.ink} />
        </Pressable>
        <View className="flex-1" />
        <Pressable
          testID="live-more"
          accessibilityRole="button"
          accessibilityLabel={t("app.more")}
          onPress={() => setMenu(true)}
          className="h-9 w-9 items-center justify-center rounded-full"
        >
          <MoreHorizontal size={20} color={colors["ink-soft"]} />
        </Pressable>
      </View>
      <ActionSheet
        visible={menu}
        title={summary.title}
        actions={actions}
        onClose={() => setMenu(false)}
      />
      <ReportSheet subject={reporting} onClose={() => setReporting(null)} />
    </View>
  );
}
