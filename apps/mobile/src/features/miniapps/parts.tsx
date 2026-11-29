import type { common } from "@tokuly/api";
import { Image } from "expo-image";
import { Text, View } from "react-native";
import { mediaUrl } from "#/lib/config";
import { INK_ON_BRIGHT } from "#/lib/theme";

/** A mini app's icon, or its initial on a tile. */
export function AppIcon({
  icon,
  name,
  size = 40,
}: {
  icon?: common.Image;
  name: string;
  size?: number;
}) {
  const fitting = [...(icon?.variants ?? [])]
    .sort((a, b) => a.size - b.size)
    .find((variant) => variant.size >= size * 3);
  const url = mediaUrl(fitting?.url || icon?.url);
  return (
    <View
      className="items-center justify-center overflow-hidden border-2 border-ink bg-sky"
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.28) }}
    >
      {url ? (
        <Image source={url} style={{ width: "100%", height: "100%" }} contentFit="cover" />
      ) : (
        <Text
          className="font-black"
          style={{ color: INK_ON_BRIGHT, fontSize: Math.round(size * 0.42) }}
        >
          {Array.from(name.trim() || "?")[0]?.toUpperCase()}
        </Text>
      )}
    </View>
  );
}
