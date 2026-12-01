import { common, media } from "@tokuly/api";
import { durationLimit } from "@tokuly/core/errors";
import {
  type CreateSearch,
  circleOf,
  clock,
  completeToken,
  DEFAULT_SETTINGS,
  MAX_CAPTION,
  type ShortSettings,
  type SoundChoice,
  soundInput,
  tokenAtCaret,
} from "@tokuly/core/shorts";
import { router, useNavigation, usePreventRemove } from "expo-router";
import { Camera, Film, Shuffle } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "#/components/button";
import { ChoiceRow, SwitchRow } from "#/components/form-rows";
import { EmptyState, Section, Spinner } from "#/components/page";
import { CameraScreen } from "#/features/media/camera-screen";
import { useRecordingLimits } from "#/features/media/limits";
import { pickFromLibrary } from "#/features/media/pick";
import { type LocalMedia, submitPost } from "#/features/media/posts";
import { useTrimmer } from "#/features/media/trim-screen";
import { webScreenHref } from "#/features/web/handoff";
import { errorMessage } from "#/lib/errors";
import i18n from "#/lib/i18n";
import { useTheme } from "#/lib/theme";
import { useHashtagSuggestions, useMyChannels, useShort, useSound } from "./data";
import { SettingsFields } from "./settings-fields";
import { SoundField } from "./sound-field";

/**
 * Posting a short: a vertical video recorded here or picked from the
 * library, cut down to the server's limit when it is longer, a caption with
 * hashtags (suggested while typing), the channel, its sound, who sees it and
 * what others may do with it. It goes up in the background; "my shorts"
 * shows how it is doing. A link can start it from a sound, a remix or a
 * hashtag (`search`).
 */
export function CreateShortScreen({ search = {} }: { search?: CreateSearch }) {
  const { t } = useTranslation("shorts");
  const { t: tm } = useTranslation("mobile");
  const { colors } = useTheme();
  const limit = useRecordingLimits((limits) => limits[media.AssetPurpose.SHORT]);
  const channels = useMyChannels();
  const [channelId, setChannelId] = useState("");
  const [video, setVideo] = useState<LocalMedia | null>(null);
  const [caption, setCaption] = useState(search.tag ? `#${search.tag} ` : "");
  const [caret, setCaret] = useState(0);
  const [settings, setSettings] = useState<ShortSettings>(DEFAULT_SETTINGS);
  const [notify, setNotify] = useState(true);
  const [sound, setSound] = useState<SoundChoice>({ kind: "own", title: "" });
  const [camera, setCamera] = useState(false);
  const [busy, setBusy] = useState(false);
  const [posted, setPosted] = useState(false);
  const navigation = useNavigation();
  const trimmer = useTrimmer();
  const token = tokenAtCaret(caption, caret);
  const suggestions = useHashtagSuggestions(token?.kind === "hashtag" ? token.query : "");

  // "Use this sound" and "remix this short": what the link asked for.
  const linkedSound = useSound(search.sound);
  const [soundApplied, setSoundApplied] = useState(false);
  if (linkedSound.data && !soundApplied) {
    setSoundApplied(true);
    if (linkedSound.data.reusable) setSound({ kind: "existing", sound: linkedSound.data });
  }
  const remixOf = useShort(search.remix);

  const myChannels = channels.data?.channels ?? [];
  const channel = myChannels.find((entry) => entry.summary?.id === channelId) ?? myChannels[0];

  // Leaving gives up the video and what was typed, so it asks first. Once posted it does not:
  // the guard goes off through state, and the form leaves in the effect below, after that
  // render (leaving while the guard is still on would be held back again, without end).
  usePreventRemove(video !== null && !posted, ({ data }) =>
    Alert.alert(t("create.leaveTitle"), t("create.leaveBody"), [
      { text: t("create.keepEditing"), style: "cancel" },
      {
        text: t("create.leave"),
        style: "destructive",
        onPress: () => navigation.dispatch(data.action),
      },
    ]),
  );
  useEffect(() => {
    if (posted) router.replace("/shorts/mine");
  }, [posted]);

  /** A video longer than the server takes is cut down first (or not taken). */
  const take = async (picked: LocalMedia) => {
    if (picked.duration && picked.duration > limit) {
      const trimmed = await trimmer.trim(picked, limit);
      if (!trimmed) return;
      setVideo(trimmed);
    } else setVideo(picked);
  };
  const pick = async () => {
    try {
      const result = await pickFromLibrary({ kinds: ["videos"], limit: 1 });
      if (!result) return;
      if ("denied" in result) return Alert.alert(tm("chat.photoDenied"));
      if (result.media[0]) await take(result.media[0]);
    } catch (error) {
      Alert.alert(errorMessage(error, { namespace: "shorts" }));
    }
  };

  const post = async () => {
    if (!video || !channel?.summary) return;
    setBusy(true);
    try {
      const soundDraft = soundInput(sound)?.sound;
      await submitPost(
        {
          kind: "short",
          short: {
            caption: caption.trim(),
            visibility: settings.visibility,
            circleId: circleOf(settings),
            commentsEnabled: settings.commentsEnabled,
            channelId: channel.summary.id,
            allowRemix: settings.allowRemix,
            allowDuet: settings.allowDuet,
            notifySubscribers: notify,
            sound: soundDraft,
            remix:
              search.remix && remixOf.data
                ? { shortId: remixOf.data.id, kind: search.kind ?? "remix" }
                : undefined,
          },
        },
        [video],
      );
      setPosted(true);
    } catch (error) {
      Alert.alert(errorMessage(error, { namespace: "shorts" }));
    } finally {
      setBusy(false);
    }
  };

  if (channels.isPending) return <Spinner />;
  if (!channel)
    return (
      <View className="flex-1 justify-center bg-bg">
        <EmptyState
          emoji="📡"
          title={t("create.needChannel")}
          body={t("create.needChannelBody")}
          action={
            <Button
              testID="short-make-channel"
              onPress={() => router.push(webScreenHref("/studio/channels/new") as never)}
            >
              {t("create.makeChannel")}
            </Button>
          }
        />
      </View>
    );

  const canPost =
    Boolean(video) &&
    (settings.visibility !== common.Visibility.CIRCLE || settings.circleId) &&
    !busy;
  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg" testID="short-composer">
      <ScrollView
        contentContainerClassName="gap-4 px-4 pt-4 pb-12"
        keyboardShouldPersistTaps="handled"
      >
        {search.remix && remixOf.data && (
          <View
            testID="short-remix-banner"
            className="flex-row items-center gap-2 rounded-card bg-brand-soft px-4 py-3"
          >
            <Shuffle color={colors.ink} size={20} />
            <Text className="flex-1 font-bold text-ink">
              {t(search.kind === "duet" ? "create.duetOf" : "create.remixOf", {
                name: remixOf.data.channel?.name ?? "",
              })}
            </Text>
          </View>
        )}
        {video ? (
          <View className="flex-row items-center gap-3 rounded-card bg-surface p-3">
            <Text className="text-3xl">🎬</Text>
            <Text testID="short-video" className="flex-1 font-bold text-ink" numberOfLines={1}>
              {video.duration ? clock(video.duration) : video.name}
            </Text>
            <Button size="sm" variant="ghost" onPress={() => setVideo(null)}>
              {t("create.remove")}
            </Button>
          </View>
        ) : (
          <View className="gap-3">
            <Text className="text-sm text-ink-soft">
              {tm("shorts.pickHint", { limit: durationLimit(i18n, limit) })}
            </Text>
            <View className="flex-row gap-3">
              <Button
                testID="short-pick"
                variant="secondary"
                icon={<Film color={colors.ink} size={18} />}
                onPress={() => void pick()}
              >
                {t("create.choose")}
              </Button>
              <Button
                testID="short-record"
                variant="secondary"
                icon={<Camera color={colors.ink} size={18} />}
                onPress={() => setCamera(true)}
              >
                {tm("shorts.record")}
              </Button>
            </View>
          </View>
        )}
        <View className="gap-1">
          <Text className="px-1 text-xs font-black text-ink-soft">{t("form.caption")}</Text>
          <TextInput
            testID="short-caption-input"
            value={caption}
            maxLength={MAX_CAPTION}
            multiline
            onChangeText={setCaption}
            onSelectionChange={(event) => setCaret(event.nativeEvent.selection.end)}
            placeholder={t("form.captionPlaceholder")}
            placeholderTextColor={colors["ink-faint"]}
            className="min-h-[96px] rounded-control bg-surface px-4 py-3 text-base text-ink"
          />
          <Text className="px-1 text-right text-xs text-ink-faint">
            {t("form.captionHint", { count: caption.length, max: MAX_CAPTION })}
          </Text>
          {token?.kind === "hashtag" && (suggestions.data?.length ?? 0) > 0 && (
            <View className="flex-row flex-wrap gap-2" accessibilityLabel={t("form.suggestions")}>
              {suggestions.data!.map((hashtag) => (
                <Pressable
                  key={hashtag.tag}
                  accessibilityRole="button"
                  onPress={() => {
                    const done = completeToken(caption, token.start, caret, `#${hashtag.tag}`);
                    setCaption(done.text);
                    setCaret(done.caret);
                  }}
                  className="rounded-full bg-brand-soft px-3 py-1.5"
                >
                  <Text className="font-bold text-brand-strong">#{hashtag.tag}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
        {myChannels.length > 1 && (
          <Section>
            <ChoiceRow
              testID="short-channel"
              label={t("form.channel")}
              value={channel.summary?.id ?? ""}
              choices={myChannels.map((entry) => ({
                value: entry.summary?.id ?? "",
                label: entry.summary?.name ?? "",
                hint: `@${entry.summary?.handle ?? ""}`,
              }))}
              onChange={setChannelId}
            />
          </Section>
        )}
        <Section title={t("form.sound.title")} lead={t("form.sound.lead")}>
          <SoundField value={sound} onChange={setSound} />
        </Section>
        <Section title={t("form.audience")}>
          <SettingsFields value={settings} onChange={setSettings} />
          <SwitchRow
            testID="short-notify-switch"
            label={t("form.notify")}
            hint={t("form.notifyHint")}
            value={notify}
            onChange={setNotify}
          />
        </Section>
        <Button
          testID="short-post"
          block
          size="lg"
          loading={busy}
          disabled={!canPost}
          onPress={() => void post()}
        >
          {t("create.post")}
        </Button>
      </ScrollView>
      {trimmer.element}
      <Modal visible={camera} animationType="slide" onRequestClose={() => setCamera(false)}>
        <CameraScreen
          limitSeconds={limit}
          photos={false}
          onClose={() => setCamera(false)}
          onCapture={(captured) => {
            setCamera(false);
            void take(captured);
          }}
        />
      </Modal>
    </SafeAreaView>
  );
}
