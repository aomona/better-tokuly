import { media } from "@tokuly/api";
import { durationLimit } from "@tokuly/core/errors";
import { DESCRIPTION_MAX, formatClock, TITLE_MAX, titleFromFile } from "@tokuly/core/video";
import { router } from "expo-router";
import { Camera, Film } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Modal, Text, View } from "react-native";
import { Button } from "#/components/button";
import { Page, Section, Spinner } from "#/components/page";
import { TextField } from "#/components/text-field";
import { CameraScreen } from "#/features/media/camera-screen";
import { useRecordingLimits } from "#/features/media/limits";
import { pickFromLibrary } from "#/features/media/pick";
import { type LocalMedia, submitPost } from "#/features/media/posts";
import { webScreenHref } from "#/features/web/handoff";
import { errorMessage } from "#/lib/errors";
import i18n from "#/lib/i18n";
import { useTheme } from "#/lib/theme";
import { ChannelPicker } from "./channel-picker";
import { useStudioChannel } from "./data";

/**
 * `/studio/upload`: a video from the library or the camera, its title and
 * description, and off it goes — the upload runs in the background and the
 * studio shows how it is doing (`PostsBanner`). When it is up a draft is
 * made, and the studio's editor publishes it.
 */
export function UploadScreen() {
  const { t } = useTranslation("video");
  const { t: tm } = useTranslation("mobile");
  const { colors } = useTheme();
  const { query, channels, channel, select } = useStudioChannel();
  const limit = useRecordingLimits((limits) => limits[media.AssetPurpose.VIDEO]);
  const [picked, setPicked] = useState<LocalMedia | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [camera, setCamera] = useState(false);
  const [busy, setBusy] = useState(false);

  const take = (item: LocalMedia) => {
    if (item.duration && item.duration > limit)
      return Alert.alert(tm("videoStudio.tooLong", { limit: durationLimit(i18n, limit) }));
    setPicked(item);
    // The file's name is a first title, unless the person already wrote one.
    setTitle((current) => current || titleFromFile(item.name));
  };
  const pick = async () => {
    try {
      const result = await pickFromLibrary({ kinds: ["videos"], limit: 1 });
      if (!result) return;
      if ("denied" in result) return Alert.alert(tm("chat.photoDenied"));
      if (result.media[0]) take(result.media[0]);
    } catch (error) {
      Alert.alert(errorMessage(error, { namespace: "video" }));
    }
  };

  const start = async () => {
    if (!picked || !channel?.summary) return;
    setBusy(true);
    try {
      await submitPost(
        {
          kind: "video",
          videoDraft: {
            channelId: channel.summary.id,
            title: title.trim(),
            description: description.trim(),
          },
        },
        [picked],
      );
      router.replace("/studio");
    } catch (error) {
      Alert.alert(errorMessage(error, { namespace: "video" }));
    } finally {
      setBusy(false);
    }
  };

  if (query.isPending) return <Spinner />;
  if (!channel?.summary)
    return (
      <Page testID="upload-needs-channel">
        <Text className="text-xl font-black text-ink">{t("studio.upload.needChannel")}</Text>
        <Text className="text-sm text-ink-soft">{t("studio.upload.needChannelBody")}</Text>
        <Button onPress={() => router.push(webScreenHref("/studio/channels/new") as never)}>
          {t("studio.welcome.action")}
        </Button>
      </Page>
    );

  return (
    <Page testID="studio-upload-screen">
      <View className="-mx-4">
        <ChannelPicker channels={channels} selectedId={channel.summary.id} onSelect={select} />
      </View>
      {channels.length > 1 && (
        <Text className="px-1 text-sm text-ink-soft">
          {t("studio.upload.toChannel", { name: channel.summary.name })}
        </Text>
      )}

      {picked ? (
        <View className="flex-row items-center gap-3 rounded-card bg-surface p-3">
          <Text className="text-3xl">🎬</Text>
          <View className="flex-1">
            <Text testID="upload-file" numberOfLines={1} className="font-bold text-ink">
              {picked.name}
            </Text>
            {picked.duration ? (
              <Text className="text-xs text-ink-soft">{formatClock(picked.duration)}</Text>
            ) : null}
          </View>
          <Button size="sm" variant="ghost" onPress={() => setPicked(null)}>
            {tm("videoStudio.remove")}
          </Button>
        </View>
      ) : (
        <View className="gap-3">
          <Text className="text-sm text-ink-soft">
            {tm("videoStudio.pickHint", { limit: durationLimit(i18n, limit) })}
          </Text>
          <View className="flex-row gap-3">
            <Button
              testID="upload-pick"
              variant="secondary"
              icon={<Film color={colors.ink} size={18} />}
              onPress={() => void pick()}
            >
              {t("studio.upload.choose")}
            </Button>
            <Button
              testID="upload-record"
              variant="secondary"
              icon={<Camera color={colors.ink} size={18} />}
              onPress={() => setCamera(true)}
            >
              {tm("videoStudio.record")}
            </Button>
          </View>
        </View>
      )}

      <Section title={t("studio.upload.detailsTitle")} lead={tm("videoStudio.detailsLead")}>
        <View className="gap-4 p-4">
          <TextField
            testID="upload-title"
            label={t("studio.editor.title")}
            value={title}
            maxLength={TITLE_MAX}
            placeholder={t("studio.editor.titlePlaceholder")}
            onChangeText={setTitle}
          />
          <TextField
            testID="upload-description"
            label={t("studio.editor.description")}
            value={description}
            maxLength={DESCRIPTION_MAX}
            multiline
            placeholder={t("studio.editor.descriptionPlaceholder")}
            onChangeText={setDescription}
          />
        </View>
      </Section>

      <Button
        testID="upload-start"
        block
        size="lg"
        loading={busy}
        disabled={!picked || !title.trim() || busy}
        onPress={() => void start()}
      >
        {tm("videoStudio.start")}
      </Button>
      <Text className="px-1 text-center text-xs text-ink-soft">{tm("videoStudio.startHint")}</Text>

      <Modal visible={camera} animationType="slide" onRequestClose={() => setCamera(false)}>
        <CameraScreen
          limitSeconds={limit}
          photos={false}
          onClose={() => setCamera(false)}
          onCapture={(captured) => {
            setCamera(false);
            take(captured);
          }}
        />
      </Modal>
    </Page>
  );
}
