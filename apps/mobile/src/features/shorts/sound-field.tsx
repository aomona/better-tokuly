import type { shorts } from "@tokuly/api";
import { compactCount } from "@tokuly/core/engagement";
import { type SoundChoice, soundTitle } from "@tokuly/core/shorts";
import { Music2, X } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { Tabs } from "#/components/tabs";
import { TextField } from "#/components/text-field";
import { useTheme } from "#/lib/theme";
import { useSoundSuggestions } from "./data";

/** A sound picked from the ones in use is waiting for its id until one is tapped. */
const NONE_YET = { id: "" } as shorts.Sound;

/**
 * Where a new short's sound comes from: the video's own audio (an original
 * sound, named or not), a sound already in use that its owner lets others
 * take, or a track named by hand.
 */
export function SoundField({
  value,
  onChange,
}: {
  value: SoundChoice;
  onChange(value: SoundChoice): void;
}) {
  const { t, i18n } = useTranslation("shorts");
  const { colors } = useTheme();
  const [query, setQuery] = useState("");
  const picked = value.kind === "existing" && value.sound.id ? value.sound : undefined;
  const suggestions = useSoundSuggestions(query.trim(), value.kind === "existing" && !picked);
  const original = (name: string) => t("sound.original", { name });
  return (
    <View className="gap-3 px-4 py-3">
      <Tabs
        testID="short-sound-kind"
        items={[
          { value: "own", label: t("form.sound.own") },
          { value: "existing", label: t("form.sound.existing") },
          { value: "external", label: t("form.sound.external") },
        ]}
        value={value.kind}
        onChange={(kind) =>
          onChange(
            kind === "own"
              ? { kind, title: "" }
              : kind === "external"
                ? { kind, title: "", artist: "" }
                : { kind, sound: NONE_YET },
          )
        }
      />
      {value.kind === "own" && (
        <TextField
          testID="short-sound-title"
          label={t("form.sound.ownTitle")}
          hint={t("form.sound.ownHint")}
          value={value.title}
          maxLength={100}
          onChangeText={(title) => onChange({ kind: "own", title })}
        />
      )}
      {value.kind === "external" && (
        <>
          <TextField
            testID="short-track-title"
            label={t("form.sound.trackTitle")}
            value={value.title}
            maxLength={100}
            onChangeText={(title) => onChange({ ...value, title })}
          />
          <TextField
            label={t("form.sound.trackArtist")}
            value={value.artist}
            maxLength={100}
            onChangeText={(artist) => onChange({ ...value, artist })}
          />
        </>
      )}
      {value.kind === "existing" &&
        (picked ? (
          <View
            testID="short-picked-sound"
            className="flex-row items-center gap-3 rounded-2xl bg-brand-soft px-3 py-2.5"
          >
            <Music2 color={colors.ink} size={20} />
            <Text className="flex-1 font-bold text-ink" numberOfLines={1}>
              {soundTitle(picked, original)}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("form.sound.change")}
              onPress={() => onChange({ kind: "existing", sound: NONE_YET })}
              className="p-2"
            >
              <X color={colors.ink} size={20} />
            </Pressable>
          </View>
        ) : (
          <>
            <TextField
              testID="short-sound-search"
              label={t("form.sound.search")}
              value={query}
              placeholder={t("form.sound.searchPlaceholder")}
              onChangeText={setQuery}
            />
            {(suggestions.data ?? [])
              .filter((sound) => sound.reusable)
              .map((sound) => (
                <Pressable
                  key={sound.id}
                  testID={`short-sound-${sound.id}`}
                  accessibilityRole="button"
                  onPress={() => onChange({ kind: "existing", sound })}
                  className="flex-row items-center gap-3 py-1.5"
                >
                  <View className="size-10 items-center justify-center rounded-2xl bg-pink">
                    <Music2 color="white" size={20} />
                  </View>
                  <View className="flex-1">
                    <Text className="font-bold text-ink" numberOfLines={1}>
                      {soundTitle(sound, original)}
                    </Text>
                    <Text className="text-xs text-ink-soft">
                      {t("sound.uses", {
                        count: compactCount(Number(sound.useCount), i18n.language),
                      })}
                    </Text>
                  </View>
                </Pressable>
              ))}
            {suggestions.data?.length === 0 && (
              <Text className="text-sm text-ink-soft">{t("form.sound.none")}</Text>
            )}
          </>
        ))}
    </View>
  );
}
