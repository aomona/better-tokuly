import { useQueryClient } from "@tanstack/react-query";
import { type common, community } from "@tokuly/api";
import {
  communityKeys,
  emptyThreadPoll,
  parseTags,
  pollInput,
  pollReady,
  type ThreadPollDraft,
} from "@tokuly/core/community";
import { router } from "expo-router";
import { BarChart3, ImagePlus, Sticker, X } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, Text, View } from "react-native";
import { Button } from "#/components/button";
import { EmptyState, Page, Spinner } from "#/components/page";
import { TextField } from "#/components/text-field";
import { PhotoStrip } from "#/features/media/photo-strip";
import { usePhotoUploads } from "#/features/media/photos";
import { StampPicker } from "#/features/stamps/picker";
import { StampImage } from "#/features/stamps/stamp-image";
import { errorMessage } from "#/lib/errors";
import { useTheme } from "#/lib/theme";
import { asAccount, boardClient, MAX_IMAGES, NS, useChannels, useCommunity } from "./data";
import { ThreadPollEditor } from "./poll-editor";

/**
 * `/g/<handle>/new`: starting a thread in one of the channels the caller
 * may post in (`?channel=` picks it): a title and at least one of text,
 * pictures, a stamp or a poll; tags.
 */
export function ComposeThreadScreen({ handle, channel }: { handle: string; channel?: string }) {
  const { t } = useTranslation(NS);
  const queryClient = useQueryClient();
  const c = useCommunity(handle).data;
  const channels = useChannels(c?.id ?? "", Boolean(c));
  const open = (channels.data ?? []).filter((each) => each.canPost);
  const [channelId, setChannelId] = useState(channel ?? "");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  const [stamp, setStamp] = useState<common.StampRef>();
  const [pickingStamp, setPickingStamp] = useState(false);
  const [poll, setPoll] = useState<ThreadPollDraft>();
  const photos = usePhotoUploads(MAX_IMAGES);
  const [sending, setSending] = useState(false);
  const { t: tm } = useTranslation("mobile");
  const { colors } = useTheme();

  if (!c || channels.isPending) return <Spinner />;
  if (open.length === 0)
    return (
      <View className="flex-1 bg-bg">
        <EmptyState emoji="🙊" title={t("compose.noChannel")} />
      </View>
    );
  const chosen = open.find((each) => each.id === channelId) ?? open[0];

  const hasContent =
    Boolean(body.trim()) || photos.photos.length > 0 || Boolean(stamp) || Boolean(poll);
  const ready =
    Boolean(title.trim()) &&
    hasContent &&
    (!poll || pollReady(poll)) &&
    !photos.busy &&
    !photos.failed;

  const post = async () => {
    if (!chosen || !ready || sending) return;
    setSending(true);
    try {
      const answer = await asAccount(() =>
        boardClient().createThread({
          channelId: chosen.id,
          title: title.trim(),
          body: body.trim(),
          assetIds: photos.assetIds,
          stampId: stamp?.id ?? "",
          poll: poll ? pollInput(poll) : undefined,
          tags: parseTags(tags, 5),
        }),
      );
      if (!answer) return;
      const { thread } = answer;
      void queryClient.invalidateQueries({ queryKey: communityKeys.threadLists(c.id) });
      void queryClient.invalidateQueries({ queryKey: communityKeys.channels(c.id) });
      if (thread?.state === community.PostState.HIDDEN) Alert.alert(t("compose.held"));
      router.back();
      if (thread) router.push(`/g/${c.handle}/t/${thread.shortId}`);
    } catch (error) {
      Alert.alert(errorMessage(error, { namespace: NS }));
    } finally {
      setSending(false);
    }
  };

  return (
    <Page testID="thread-compose">
      <View className="gap-2">
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("compose.channel")}</Text>
        <View className="flex-row flex-wrap gap-2">
          {open.map((each) => {
            const picked = each.id === chosen?.id;
            return (
              <Pressable
                key={each.id}
                testID={`compose-channel-${each.id}`}
                accessibilityRole="radio"
                accessibilityState={{ checked: picked }}
                onPress={() => setChannelId(each.id)}
                className={`rounded-full px-3 py-1.5 ${picked ? "bg-brand" : "bg-surface"}`}
              >
                <Text className={`text-sm font-bold ${picked ? "text-on-brand" : "text-ink"}`}>
                  {`${each.emoji ? `${each.emoji} ` : ""}${each.name}`}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {chosen?.anonymous && (
          <Text className="rounded-control bg-surface-2 px-3 py-2 text-xs leading-5 text-ink-soft">
            {`🎭 ${t("anonymous.body")}`}
          </Text>
        )}
      </View>
      <TextField
        testID="compose-title"
        label={t("compose.title")}
        placeholder={t("compose.titlePlaceholder")}
        maxLength={100}
        value={title}
        onChangeText={setTitle}
      />
      <TextField
        testID="compose-body"
        label={t("compose.body")}
        multiline
        maxLength={5000}
        placeholder={t("compose.bodyPlaceholder")}
        value={body}
        onChangeText={setBody}
        style={{ minHeight: 160 }}
      />
      <View className="flex-row items-center gap-1">
        <Pressable
          testID="compose-add-photo"
          accessibilityRole="button"
          accessibilityLabel={t("compose.addImage")}
          disabled={photos.full}
          onPress={async () => {
            try {
              if ((await photos.pick()) === "denied") Alert.alert(tm("chat.photoDenied"));
            } catch (error) {
              Alert.alert(errorMessage(error, { namespace: NS }));
            }
          }}
          className={`rounded-full p-2.5 ${photos.full ? "opacity-40" : ""}`}
        >
          <ImagePlus color={colors.brand} size={22} />
        </Pressable>
        <Pressable
          testID="compose-add-stamp"
          accessibilityRole="button"
          accessibilityLabel={t("compose.stamp")}
          onPress={() => setPickingStamp(true)}
          className="rounded-full p-2.5"
        >
          <Sticker color={colors.brand} size={22} />
        </Pressable>
        <Pressable
          testID="compose-add-poll"
          accessibilityRole="button"
          accessibilityLabel={t("poll.add")}
          accessibilityState={{ selected: Boolean(poll) }}
          onPress={() => setPoll(poll ? undefined : emptyThreadPoll())}
          className={`rounded-full p-2.5 ${poll ? "bg-brand-soft" : ""}`}
        >
          <BarChart3 color={colors.brand} size={22} />
        </Pressable>
      </View>
      <PhotoStrip photos={photos.photos} onRemove={photos.remove} />
      {stamp && (
        <View className="self-start">
          <StampImage stamp={stamp} size={112} />
          <Pressable
            testID="compose-remove-stamp"
            accessibilityRole="button"
            accessibilityLabel={t("compose.removeStamp")}
            onPress={() => setStamp(undefined)}
            className="absolute -top-1 -right-2 rounded-full bg-ink p-1"
          >
            <X color={colors.surface} size={14} />
          </Pressable>
        </View>
      )}
      {poll && (
        <ThreadPollEditor poll={poll} onChange={setPoll} onRemove={() => setPoll(undefined)} />
      )}
      <TextField
        testID="compose-tags"
        label={t("compose.tags")}
        hint={t("compose.tagsHint")}
        autoCapitalize="none"
        value={tags}
        onChangeText={setTags}
      />
      <Button
        testID="compose-post"
        size="lg"
        block
        loading={sending}
        // The server wants more than a title: text, pictures, a stamp or a poll.
        disabled={!ready}
        onPress={() => void post()}
      >
        {t("compose.post")}
      </Button>
      <StampPicker
        visible={pickingStamp}
        onPick={(picked) => {
          setStamp(picked);
          setPickingStamp(false);
        }}
        onClose={() => setPickingStamp(false)}
      />
    </Page>
  );
}
