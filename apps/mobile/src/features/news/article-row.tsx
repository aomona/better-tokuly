import type { feed } from "@tokuly/api";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { sticker, useTheme } from "#/lib/theme";
import { ArticlePicture, FeedbackButtons, PublishedAt, RandomPickChip, SourceIcon } from "./parts";

/**
 * An article in the list: its source and age, its title (soft once read),
 * the first tags and the picture on the right. The row opens the article;
 * the two feedback buttons answer in place.
 */
export function ArticleRow({ article }: { article: feed.NewsArticle }) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={`news-article-${article.id}`}
      accessibilityRole="link"
      onPress={() => router.push(`/news/${article.id}`)}
      className="flex-row gap-3 rounded-card bg-surface p-3"
      style={sticker(colors, "sm")}
    >
      <View className="min-w-0 flex-1 gap-1.5">
        <View className="min-w-0 flex-row items-center gap-1.5">
          <SourceIcon source={article.source} />
          <Text numberOfLines={1} className="shrink text-xs font-bold text-ink-soft">
            {article.source?.name}
          </Text>
          <Text className="text-xs text-ink-soft">·</Text>
          <PublishedAt at={article.publishedAt} />
        </View>
        <Text
          numberOfLines={3}
          className={`text-base leading-snug font-black ${article.clicked ? "text-ink-soft" : "text-ink"}`}
        >
          {article.title}
        </Text>
        <View className="mt-auto min-w-0 flex-row items-center gap-2 pt-1">
          {article.randomPick && <RandomPickChip />}
          <Text numberOfLines={1} className="min-w-0 flex-1 text-xs font-bold text-ink-faint">
            {article.tags
              .slice(0, 3)
              .map((tag) => `#${tag}`)
              .join(" ")}
          </Text>
          <FeedbackButtons article={article} compact />
        </View>
      </View>
      <ArticlePicture url={article.imageUrl} className="size-24 rounded-xl" />
    </Pressable>
  );
}
