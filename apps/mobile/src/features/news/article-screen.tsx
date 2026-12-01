import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Code, errorReason, feed, isApiError } from "@tokuly/api";
import { hostOf, newsQueries, relatedArticles, safeArticleUrl } from "@tokuly/core/news";
import { router, Stack } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { BookOpen, Dices, ExternalLink, Heart, MessageCircle, Share2 } from "lucide-react-native";
import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Share, Text, View } from "react-native";
import { Button } from "#/components/button";
import { EmptyState, Page, Spinner } from "#/components/page";
import { WEB_URL } from "#/lib/config";
import { errorMessage } from "#/lib/errors";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { NS, newsClient, recordClick } from "./data";
import {
  ArticlePicture,
  FeedbackButtons,
  newsHref,
  PublishedAt,
  SourceIcon,
  TagChip,
} from "./parts";

/**
 * `/news/<id>`: what the app knows about an article — picture, source,
 * summary, why it was shown — with the way out to the full text in the
 * browser and the reader's feedback. Opening it is what counts as reading:
 * the click is recorded here, once per visit.
 */
export function ArticleScreen({ articleId }: { articleId: string }) {
  const { t } = useTranslation(NS);
  const { t: tm } = useTranslation("mobile");
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const detail = useQuery(newsQueries.article(newsClient, articleId));
  const article = detail.data?.article;

  const loadedId = article?.id;
  const alreadyClicked = article?.clicked ?? false;
  // `alreadyClicked` is deliberately not a dependency: recording flips it, and must not record again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above
  useEffect(() => {
    if (loadedId) recordClick(queryClient, { id: loadedId, clicked: alreadyClicked });
  }, [loadedId, queryClient]);

  if (detail.isPending) return <Spinner />;
  if (!article) {
    const gone =
      isApiError(detail.error) &&
      (detail.error.code === Code.NotFound || errorReason(detail.error) === "INVALID_ID");
    return (
      <Page testID="news-article-gone">
        <EmptyState
          emoji={gone ? "🫥" : "🌀"}
          title={gone ? t("article.goneTitle") : errorMessage(detail.error, { namespace: NS })}
          body={gone ? t("article.goneBody") : undefined}
          action={
            <Button onPress={() => router.replace("/news")}>{t("article.backToNews")}</Button>
          }
        />
      </Page>
    );
  }

  const url = safeArticleUrl(article.url);
  const share = () => {
    Share.share({ message: `${article.title}\n${WEB_URL}/news/${article.id}` }).catch(() => {});
  };

  return (
    <Page testID="news-article">
      <ShareHeader onShare={share} />
      <ArticlePicture url={article.imageUrl} className="aspect-video w-full rounded-card" />
      <View className="min-w-0 flex-row flex-wrap items-center gap-x-2 gap-y-1">
        {article.source && (
          <Pressable
            testID="news-article-source"
            accessibilityRole="link"
            onPress={() => router.push(newsHref({ source: article.source?.id ?? "" }) as never)}
            className="min-w-0 shrink flex-row items-center gap-1.5"
          >
            <SourceIcon source={article.source} size={20} />
            <Text numberOfLines={1} className="shrink font-bold text-ink">
              {article.source.name}
            </Text>
          </Pressable>
        )}
        <Text className="text-sm text-ink-soft">·</Text>
        <PublishedAt at={article.publishedAt} className="text-sm text-ink-soft" />
      </View>
      <Text selectable className="text-2xl leading-snug font-black text-ink">
        {article.title}
      </Text>
      {article.randomPick && (
        <View className="flex-row items-start gap-2.5 rounded-2xl border-2 border-ink bg-sun p-3">
          <Dices size={20} color={INK_ON_BRIGHT} />
          <Text className="flex-1 text-sm leading-5 font-bold" style={{ color: INK_ON_BRIGHT }}>
            {t("random.explain")}
          </Text>
        </View>
      )}
      {article.summary ? (
        <Text selectable className="text-[15px] leading-6 text-ink-soft">
          {article.summary}
        </Text>
      ) : null}

      {url && (
        <View className="gap-2">
          <Button
            testID="news-read"
            size="lg"
            block
            icon={<BookOpen size={20} color={colors["on-brand"]} />}
            onPress={() => void WebBrowser.openBrowserAsync(url)}
          >
            {t("article.read")}
          </Button>
          <View className="flex-row items-center justify-center gap-1">
            <ExternalLink size={12} color={colors["ink-faint"]} />
            <Text className="text-xs text-ink-faint">
              {tm("news.opensAt", { host: hostOf(url) })}
            </Text>
          </View>
        </View>
      )}

      <View accessibilityLabel={t("feedback.title")} className="gap-3 rounded-card bg-surface p-4">
        <View>
          <Text className="font-black text-ink">{t("feedback.title")}</Text>
          <Text className="text-sm text-ink-soft">{t("feedback.lead")}</Text>
        </View>
        <FeedbackButtons article={article} />
        {article.feedback !== feed.NewsFeedback.UNSPECIFIED && (
          <Text accessibilityLiveRegion="polite" className="text-sm font-bold text-brand">
            {t(
              article.feedback === feed.NewsFeedback.MORE
                ? "feedback.thanksMore"
                : "feedback.thanksLess",
            )}
          </Text>
        )}
      </View>

      {article.tags.length > 0 && (
        <View accessibilityLabel={t("article.tags")} className="flex-row flex-wrap gap-2">
          {article.tags.map((tag) => (
            <TagChip key={tag} tag={tag} />
          ))}
        </View>
      )}

      <View className="flex-row flex-wrap items-center gap-x-4 gap-y-2">
        <Counter
          Icon={BookOpen}
          text={t("article.readers", { count: Number(article.clickCount) })}
        />
        {article.likeCount > 0n && (
          <Counter Icon={Heart} text={Number(article.likeCount).toLocaleString()} />
        )}
        {article.commentCount > 0n && (
          <Counter Icon={MessageCircle} text={Number(article.commentCount).toLocaleString()} />
        )}
      </View>
      <Related article={article} />
    </Page>
  );
}

/** The share button in the header; the same options from one render to the next. */
function ShareHeader({ onShare }: { onShare(): void }) {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const latest = useRef(onShare);
  latest.current = onShare;
  const options = useMemo(
    () => ({
      headerRight: () => (
        <Pressable
          testID="news-share"
          accessibilityRole="button"
          accessibilityLabel={t("article.share")}
          onPress={() => latest.current()}
          className="p-2"
        >
          <Share2 size={22} color={colors.ink} />
        </Pressable>
      ),
    }),
    [t, colors],
  );
  return <Stack.Screen options={options} />;
}

function Counter({ Icon, text }: { Icon: typeof Heart; text: string }) {
  const { colors } = useTheme();
  return (
    <View className="flex-row items-center gap-1.5">
      <Icon size={16} color={colors["ink-soft"]} />
      <Text className="text-sm text-ink-soft">{text}</Text>
    </View>
  );
}

/** More articles carrying the article's first tag. */
function Related({ article }: { article: feed.NewsArticle }) {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const related = useQuery(newsQueries.related(newsClient, article.tags[0] ?? ""));
  const others = relatedArticles(article, related.data?.articles);
  if (others.length === 0) return null;
  return (
    <View testID="news-related" className="mt-4 gap-2">
      <Text className="px-1 text-lg font-black text-ink">{t("article.related")}</Text>
      {others.map((other) => (
        <Pressable
          key={other.id}
          testID={`news-related-${other.id}`}
          accessibilityRole="link"
          onPress={() => router.push(`/news/${other.id}`)}
          className="flex-row items-center gap-3 rounded-2xl bg-surface p-3"
          style={sticker(colors, "sm")}
        >
          <View className="min-w-0 flex-1 gap-1">
            <Text
              numberOfLines={2}
              className={`leading-snug font-black ${other.clicked ? "text-ink-soft" : "text-ink"}`}
            >
              {other.title}
            </Text>
            <View className="min-w-0 flex-row items-center gap-1.5">
              <SourceIcon source={other.source} />
              <Text numberOfLines={1} className="shrink text-xs font-bold text-ink-soft">
                {other.source?.name}
              </Text>
              <Text className="text-xs text-ink-soft">·</Text>
              <PublishedAt at={other.publishedAt} />
            </View>
          </View>
          <ArticlePicture url={other.imageUrl} className="size-16 rounded-xl" />
        </Pressable>
      ))}
    </View>
  );
}
