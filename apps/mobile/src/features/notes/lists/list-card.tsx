import type { notes } from "@tokuly/api";
import { router } from "expo-router";
import { Globe, Lock } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { sticker, useTheme } from "#/lib/theme";

/** One list as a row: its name, whether it is public, how many people, and whose it is. */
export function ListCard({ list, showOwner }: { list: notes.NoteList; showOwner?: boolean }) {
  const { t } = useTranslation("notelists");
  const { colors } = useTheme();
  const Icon = list.public ? Globe : Lock;
  const owner = list.owner?.displayName || (list.owner && `@${list.owner.handle}`);
  return (
    <Pressable
      testID={`list-${list.id}`}
      accessibilityRole="button"
      onPress={() => router.push(`/notes/lists/${list.id}`)}
      className="flex-row items-center gap-3 rounded-card bg-surface p-3"
      style={sticker(colors, "sm")}
    >
      <View className="size-11 items-center justify-center rounded-2xl border-2 border-ink bg-sky">
        <Icon size={20} color={colors.ink} />
      </View>
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} className="font-black text-ink">
          {list.name}
        </Text>
        <Text numberOfLines={1} className="text-sm text-ink-soft">
          {[
            list.public ? t("lists.public") : t("lists.private"),
            t("lists.members", { count: list.memberCount }),
            list.public ? t("lists.followers", { count: list.followerCount }) : null,
            showOwner && owner ? t("lists.by", { name: owner }) : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </Text>
      </View>
    </Pressable>
  );
}
