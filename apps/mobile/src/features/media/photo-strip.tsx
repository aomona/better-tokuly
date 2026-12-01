import { Image } from "expo-image";
import { X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, Text, View } from "react-native";
import { errorMessage } from "#/lib/errors";
import type { PendingPhoto } from "./photos";

/** The photos of a post being written, in a row: how far each upload is, why one failed, taking one out. */
export function PhotoStrip({
  photos,
  onRemove,
}: {
  photos: PendingPhoto[];
  onRemove(key: string): void;
}) {
  const { t } = useTranslation("notes");
  if (photos.length === 0) return null;
  return (
    <ScrollView horizontal contentContainerClassName="gap-2" testID="photo-strip">
      {photos.map((photo) => (
        <View key={photo.key} className="size-24 overflow-hidden rounded-2xl bg-surface-3">
          <Image source={photo.uri} contentFit="cover" style={{ width: "100%", height: "100%" }} />
          {!photo.assetId && !photo.error && (
            <View className="absolute inset-0 items-center justify-center bg-black/40">
              <Text className="font-black text-white">{Math.round(photo.progress * 100)}%</Text>
            </View>
          )}
          {photo.error !== undefined && (
            <View className="absolute inset-0 items-center justify-center bg-danger/70 px-1">
              <Text className="text-center text-xs font-black text-white" numberOfLines={3}>
                {errorMessage(photo.error)}
              </Text>
            </View>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("uploads.remove")}
            onPress={() => onRemove(photo.key)}
            className="absolute top-1 right-1 rounded-full bg-black/60 p-1"
          >
            <X color="#ffffff" size={14} />
          </Pressable>
        </View>
      ))}
    </ScrollView>
  );
}
