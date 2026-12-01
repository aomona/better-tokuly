import { feed, type Timestamp, toMillis } from "@tokuly/api";
import { compactAge } from "@tokuly/core/format";
import { linkPreviewImage } from "@tokuly/core/media";
import { toggledFeedback } from "@tokuly/core/news";
import { formatterLocale } from "@tokuly/i18n/language";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Dices, Globe, ThumbsDown, ThumbsUp } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { SERVER_URL } from "#/lib/config";
import { INK_ON_BRIGHT, useTheme } from "#/lib/theme";
import { NS, useFeedback } from "./data";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** The list, with the filters of `params` (the order is kept only when it is the only one). */
export const newsHref = (params: Record<string, string>) => {
  const query = new URLSearchParams(params).toString();
  return query ? `/news?${query}` : "/news";
};

/**
 * Where another site's picture (an article's, a source's icon) is loaded
 * from: only this instance, which fetches it on the reader's behalf
 * (`linkPreviewImage`); asking the site itself would tell it who reads.
 */
const pictureOf = (url: string | undefined) => linkPreviewImage(url, SERVER_URL);

/** "3時間前" for the last week, a date before that. */
export function PublishedAt({ at, className }: { at: Timestamp | undefined; className?: string }) {
  const { i18n } = useTranslation(NS);
  const millis = toMillis(at);
  if (!millis) return null;
  const date = new Date(millis);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  const label =
    Date.now() - millis < WEEK_MS
      ? compactAge(i18n, millis)
      : new Intl.DateTimeFormat(
          formatterLocale(i18n.language, Intl.DateTimeFormat),
          sameYear
            ? { month: "short", day: "numeric" }
            : { year: "numeric", month: "short", day: "numeric" },
        ).format(date);
  return <Text className={className ?? "text-xs text-ink-soft"}>{label}</Text>;
}

/** A source's icon: its favicon, or a globe when it has none or it fails to load. */
export function SourceIcon({
  source,
  size = 16,
}: {
  source: Pick<feed.NewsSource, "faviconUrl"> | undefined;
  size?: number;
}) {
  const { colors } = useTheme();
  const [broken, setBroken] = useState(false);
  const src = pictureOf(source?.faviconUrl);
  if (!src || broken) return <Globe size={size} color={colors["ink-faint"]} />;
  return (
    <Image
      source={src}
      style={{ width: size, height: size, borderRadius: 4 }}
      onError={() => setBroken(true)}
    />
  );
}

/** An article's lead picture, when this instance serves it; nothing otherwise. */
export function ArticlePicture({ url, className }: { url: string; className: string }) {
  const src = pictureOf(url);
  if (!src) return null;
  return (
    <View className={`overflow-hidden bg-surface-3 ${className}`}>
      <Image source={src} style={{ width: "100%", height: "100%" }} contentFit="cover" />
    </View>
  );
}

/** The marker of an article picked at random rather than for the reader's interests. */
export function RandomPickChip() {
  const { t } = useTranslation(NS);
  return (
    <View
      accessibilityLabel={t("random.explain")}
      className="h-6 shrink-0 flex-row items-center gap-1 rounded-full border-2 border-ink bg-sun px-2"
    >
      <Dices size={13} color={INK_ON_BRIGHT} />
      <Text className="text-[11px] font-black" style={{ color: INK_ON_BRIGHT }}>
        {t("random.label")}
      </Text>
    </View>
  );
}

/** A tag that opens the list filtered by it. */
export function TagChip({ tag }: { tag: string }) {
  return (
    <Pressable
      testID={`news-tag-${tag}`}
      accessibilityRole="link"
      onPress={() => router.push(newsHref({ tag }) as never)}
      className="h-8 max-w-full justify-center rounded-full bg-surface-2 px-3 active:bg-surface-3"
    >
      <Text numberOfLines={1} className="text-sm font-bold text-ink-soft">
        #{tag}
      </Text>
    </Pressable>
  );
}

/** "More like this" / "less like this": two toggles; pressing the chosen one again takes the feedback back. */
export function FeedbackButtons({
  article,
  compact,
}: {
  article: feed.NewsArticle;
  /** Icons only (in a row of the list). */
  compact?: boolean;
}) {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const feedback = useFeedback();
  const button = (
    value: feed.NewsFeedback,
    key: "more" | "less",
    Icon: typeof ThumbsUp,
    tint: string,
  ) => {
    const pressed = article.feedback === value;
    return (
      <Pressable
        key={key}
        testID={`news-feedback-${key}`}
        accessibilityRole="button"
        accessibilityLabel={t(`feedback.${key}`)}
        accessibilityState={{ selected: pressed }}
        hitSlop={compact ? 4 : undefined}
        onPress={() =>
          feedback.mutate({ article, feedback: toggledFeedback(article.feedback, value) })
        }
        className={`flex-row items-center justify-center gap-1.5 rounded-full border-2 ${
          compact ? "size-9" : "h-11 min-w-0 flex-1 px-4"
        } ${pressed ? `border-ink ${tint}` : "border-line bg-surface"}`}
      >
        <Icon size={compact ? 16 : 18} color={pressed ? INK_ON_BRIGHT : colors["ink-soft"]} />
        {!compact && (
          <Text
            numberOfLines={1}
            className="font-bold"
            style={{ color: pressed ? INK_ON_BRIGHT : colors["ink-soft"] }}
          >
            {t(`feedback.${key}`)}
          </Text>
        )}
      </Pressable>
    );
  };
  return (
    <View className={`flex-row items-center gap-2 ${compact ? "" : "w-full"}`}>
      {button(feed.NewsFeedback.MORE, "more", ThumbsUp, "bg-lime")}
      {button(feed.NewsFeedback.LESS, "less", ThumbsDown, "bg-coral")}
    </View>
  );
}
