import type { FeedContext } from "@tokuly/core/shorts";
import { Bookmark, Heart } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { EmptyState, Spinner } from "#/components/page";
import { useShortList } from "./data";
import { ShortGrid, watch } from "./grid";

type SavedTab = "saved" | "liked";

/** The viewer's private saved and liked shorts, each opened in its own swipe list. */
export function SavedShortsScreen() {
  const { t } = useTranslation("shorts");
  const [tab, setTab] = useState<SavedTab>("saved");
  const context: FeedContext = { kind: tab };
  const list = useShortList(context);
  const items = list.data?.pages.flatMap((page) => page.entries.map((entry) => entry.short)) ?? [];
  return (
    <View className="flex-1 bg-bg" testID="shorts-saved-screen">
      <View className="flex-row border-b border-line">
        {(["saved", "liked"] as const).map((key) => {
          const selected = key === tab;
          return (
            <Pressable
              key={key}
              testID={`shorts-saved-tab-${key}`}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              onPress={() => setTab(key)}
              className={`flex-1 flex-row items-center justify-center gap-2 py-3 ${selected ? "border-b-2 border-accent" : ""}`}
            >
              {key === "saved" ? (
                <Bookmark size={18} color={selected ? "#e84a83" : "#777"} />
              ) : (
                <Heart size={18} color={selected ? "#e84a83" : "#777"} />
              )}
              <Text className={`font-black ${selected ? "text-accent" : "text-ink-soft"}`}>
                {t(`saved.tabs.${key}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {list.isPending ? (
        <Spinner />
      ) : list.isError ? (
        <EmptyState
          emoji="😵"
          title={t("feed.gone")}
          body={t("feed.goneBody")}
          action={<Text onPress={() => void list.refetch()}>{t("feed.retry")}</Text>}
        />
      ) : (
        <ShortGrid
          shorts={items}
          onPress={(short) => watch(context, short)}
          onEnd={() => list.hasNextPage && !list.isFetchingNextPage && void list.fetchNextPage()}
          empty={
            <EmptyState
              emoji={tab === "saved" ? "🔖" : "💜"}
              title={t(tab === "saved" ? "saved.empty" : "saved.emptyLiked")}
              body={t(tab === "saved" ? "saved.emptyBody" : "saved.emptyLikedBody")}
            />
          }
        />
      )}
    </View>
  );
}
