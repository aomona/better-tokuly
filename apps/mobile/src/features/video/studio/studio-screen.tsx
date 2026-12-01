import { FlashList } from "@shopify/flash-list";
import { common, video } from "@tokuly/api";
import {
  formatCount,
  STUDIO_FILTERS,
  type StudioFilter,
  VIDEO_VISIBILITIES,
} from "@tokuly/core/video";
import { router } from "expo-router";
import { Eye, Plus, Upload } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, Text, View } from "react-native";
import { ActionSheet, type SheetAction } from "#/components/action-sheet";
import { Button } from "#/components/button";
import { EmptyState, Spinner } from "#/components/page";
import { Tabs } from "#/components/tabs";
import { PostsBanner } from "#/features/media/posts-banner";
import { webScreenHref } from "#/features/web/handoff";
import { useTheme } from "#/lib/theme";
import { alertError } from "../data";
import { ChannelAvatar, Thumbnail } from "../video-card";
import { ChannelPicker } from "./channel-picker";
import { studioVideos, useStudioActions, useStudioChannel, useStudioVideos } from "./data";
import { VideoStateChips } from "./state-chips";

const { ProcessingState, VideoStatus } = video;

/**
 * The creator's home: without a channel the three steps to a first video;
 * with one, the channel, the way to upload and every video with its state
 * (hold the ⋯ for editing, publishing, taking back, deleting).
 */
export function StudioScreen() {
  const { t } = useTranslation("video");
  const { colors } = useTheme();
  const { query, channels, channel, maxChannels, select } = useStudioChannel();
  if (query.isPending) return <Spinner />;
  const summary = channel?.summary;
  if (!channel || !summary) return <Welcome />;
  return (
    <View className="flex-1 bg-bg" testID="studio-screen">
      <VideoList
        key={summary.id}
        header={
          <View className="gap-4 pb-2">
            <PostsBanner kind="video" />
            <ChannelPicker channels={channels} selectedId={summary.id} onSelect={select} />
            <ChannelCard channel={channel} />
            <View className="flex-row gap-3 px-4">
              <View className="flex-1">
                <UploadButton />
              </View>
              {channels.length < maxChannels && (
                <Button
                  testID="studio-add-channel"
                  variant="secondary"
                  icon={<Plus size={18} color={colors.ink} />}
                  onPress={() => router.push(webScreenHref("/studio/channels/new") as never)}
                >
                  {t("studio.addChannel")}
                </Button>
              )}
            </View>
          </View>
        }
        channelId={summary.id}
      />
    </View>
  );
}

function UploadButton() {
  const { t } = useTranslation("video");
  const { colors } = useTheme();
  return (
    <Button
      testID="studio-upload"
      block
      icon={<Upload size={18} color={colors["on-brand"]} />}
      onPress={() => router.push("/studio/upload")}
    >
      {t("studio.upload.action")}
    </Button>
  );
}

/** The channel the studio works on: its face, handle and numbers. */
function ChannelCard({ channel }: { channel: video.Channel }) {
  const { t, i18n } = useTranslation("video");
  const { colors } = useTheme();
  const summary = channel.summary;
  if (!summary) return null;
  return (
    <View testID="studio-channel" className="mx-4 gap-3 rounded-card bg-surface p-4">
      <View className="flex-row items-center gap-3">
        <ChannelAvatar channel={summary} size="lg" />
        <View className="flex-1 gap-0.5">
          <View className="flex-row flex-wrap items-center gap-2">
            <Text numberOfLines={1} className="shrink text-xl font-black text-ink">
              {summary.name}
            </Text>
            {channel.viewer?.isDefault && (
              <View className="h-6 justify-center rounded-full bg-sun px-2.5">
                <Text className="text-xs font-black text-[#17122b]">
                  {t("studio.defaultChannel")}
                </Text>
              </View>
            )}
          </View>
          <Text className="text-sm font-bold text-ink-soft">@{summary.handle}</Text>
          <Text className="text-xs font-bold text-ink-soft">
            {t("channel.subscribers", {
              count: Number(summary.subscriberCount),
              formatted: formatCount(i18n.language, summary.subscriberCount),
            })}
            {" · "}
            {t("card.views", {
              count: Number(channel.viewCount),
              formatted: formatCount(i18n.language, channel.viewCount),
            })}
          </Text>
        </View>
      </View>
      <View className="flex-row gap-2">
        <Button
          testID="studio-view-channel"
          size="sm"
          variant="secondary"
          icon={<Eye size={16} color={colors.ink} />}
          onPress={() =>
            router.push({ pathname: "/c/[handle]", params: { handle: summary.handle } })
          }
        >
          {t("studio.viewChannel")}
        </Button>
      </View>
    </View>
  );
}

/** What someone without a channel sees: the three steps to a first video. */
function Welcome() {
  const { t } = useTranslation("video");
  const steps = ["studio.welcome.step1", "studio.welcome.step2", "studio.welcome.step3"] as const;
  return (
    <View className="flex-1 items-center gap-4 bg-bg px-6 pt-10" testID="studio-welcome">
      <Text className="text-6xl">🎬</Text>
      <Text className="text-center text-2xl font-black text-ink">{t("studio.welcome.title")}</Text>
      <Text className="text-center text-sm leading-5 text-ink-soft">
        {t("studio.welcome.lead")}
      </Text>
      <View className="w-full gap-3">
        {steps.map((key, index) => (
          <View key={key} className="flex-row items-center gap-3 rounded-2xl bg-surface-2 p-3">
            <View className="size-9 items-center justify-center rounded-full border-2 border-ink bg-lime">
              <Text className="font-black text-[#17122b]">{index + 1}</Text>
            </View>
            <Text className="flex-1 font-bold text-ink">{t(key)}</Text>
          </View>
        ))}
      </View>
      <Button
        testID="studio-create-channel"
        size="lg"
        onPress={() => router.push(webScreenHref("/studio/channels/new") as never)}
      >
        {t("studio.welcome.action")}
      </Button>
    </View>
  );
}

/** Every video of a channel, whatever its state, newest first. */
function VideoList({ channelId, header }: { channelId: string; header: React.ReactElement }) {
  const { t, i18n } = useTranslation("video");
  const [filter, setFilter] = useState<StudioFilter>("all");
  const [menuFor, setMenuFor] = useState<video.VideoSummary | null>(null);
  /** The video being published: for whom is asked first. */
  const [publishing, setPublishing] = useState<video.VideoSummary | null>(null);
  const list = useStudioVideos(channelId, filter);
  const actions = useStudioActions();
  const videos = studioVideos(list.data);

  const confirmDelete = (summary: video.VideoSummary) =>
    Alert.alert(
      t("studio.confirmDelete", { title: summary.title }),
      t("studio.confirmDeleteBody"),
      [
        { text: t("actions.cancel"), style: "cancel" },
        {
          text: t("actions.delete"),
          style: "destructive",
          onPress: () => void actions.remove(summary.id).catch(alertError),
        },
      ],
    );
  const menu = (summary: video.VideoSummary): SheetAction[] => [
    {
      key: "edit",
      label: t("actions.edit"),
      onPress: () => router.push(webScreenHref(`/studio/videos/${summary.shortId}`) as never),
    },
    {
      key: "watch",
      label: t("studio.videos.watch"),
      onPress: () =>
        router.push({ pathname: "/watch/[videoId]", params: { videoId: summary.shortId } }),
    },
    ...(summary.status !== VideoStatus.DRAFT
      ? [
          {
            key: "unpublish",
            label: t("studio.publish.unpublish"),
            onPress: () => void actions.unpublish(summary.id).catch(alertError),
          },
        ]
      : // A video that failed processing cannot be published.
        summary.processing === ProcessingState.FAILED
        ? []
        : [
            {
              key: "publish",
              label: t("studio.publish.now"),
              onPress: () => setPublishing(summary),
            },
          ]),
    {
      key: "delete",
      label: t("actions.delete"),
      destructive: true,
      onPress: () => confirmDelete(summary),
    },
  ];

  return (
    <>
      <FlashList
        data={videos}
        keyExtractor={(summary) => summary.id}
        onEndReached={() => list.hasNextPage && void list.fetchNextPage()}
        ListHeaderComponent={
          <View className="gap-4 pt-4">
            {header}
            <Text className="px-4 text-xl font-black text-ink">{t("studio.videos.title")}</Text>
            <View className="px-4">
              <Tabs<StudioFilter>
                testID="studio-filter"
                value={filter}
                onChange={setFilter}
                items={STUDIO_FILTERS.map((value) => ({
                  value,
                  label: t(value === "all" ? "studio.videos.all" : `studio.state.${value}`),
                }))}
              />
            </View>
          </View>
        }
        ListEmptyComponent={
          list.isPending ? (
            <Spinner />
          ) : filter === "all" ? (
            <EmptyState
              emoji="📹"
              title={t("studio.videos.empty")}
              body={t("studio.videos.emptyBody")}
            />
          ) : (
            <EmptyState emoji="🔍" title={t("studio.videos.emptyFiltered")} />
          )
        }
        renderItem={({ item }) => (
          <View testID="studio-video" className="flex-row gap-3 px-4 py-2">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.title}
              onPress={() => router.push(webScreenHref(`/studio/videos/${item.shortId}`) as never)}
              className="flex-1 flex-row gap-3"
            >
              <Thumbnail summary={item} width={128} />
              <View className="flex-1 gap-1.5">
                <Text numberOfLines={2} className="text-sm leading-snug font-black text-ink">
                  {item.title}
                </Text>
                <VideoStateChips summary={item} />
                <Text className="text-xs font-bold text-ink-soft">
                  {t("card.views", {
                    count: Number(item.viewCount),
                    formatted: formatCount(i18n.language, item.viewCount),
                  })}
                  {" · "}
                  {t("studio.videos.likes", {
                    formatted: formatCount(i18n.language, item.likeCount),
                  })}
                  {" · "}
                  {t("studio.videos.comments", {
                    formatted: formatCount(i18n.language, item.commentCount),
                  })}
                </Text>
              </View>
            </Pressable>
            <Pressable
              testID={`studio-menu-${item.shortId}`}
              accessibilityRole="button"
              accessibilityLabel={t("card.menu", { title: item.title })}
              onPress={() => setMenuFor(item)}
              className="size-9 items-center justify-center"
            >
              <Text className="text-xl font-black text-ink-soft">⋯</Text>
            </Pressable>
          </View>
        )}
      />
      <ActionSheet
        visible={publishing !== null}
        title={t("studio.editor.audience")}
        actions={VIDEO_VISIBILITIES
          // A circle needs one chosen: that is the editor's.
          .filter((option) => option.value !== common.Visibility.CIRCLE)
          .map((option) => ({
            key: option.key,
            label: t(`visibility.${option.key}`),
            onPress: () =>
              publishing && void actions.publish(publishing.id, option.value).catch(alertError),
          }))}
        onClose={() => setPublishing(null)}
      />
      <ActionSheet
        visible={menuFor !== null}
        title={menuFor?.title}
        actions={menuFor ? menu(menuFor) : []}
        onClose={() => setMenuFor(null)}
      />
    </>
  );
}
