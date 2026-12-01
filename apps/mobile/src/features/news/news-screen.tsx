import { useInfiniteQuery } from "@tanstack/react-query";
import {
  listShape,
  type NewsParams,
  newsQueries,
  sourceLanguages,
  tagChips,
} from "@tokuly/core/news";
import { router, Stack } from "expo-router";
import { Heart, Megaphone, RotateCw, Rss, SlidersHorizontal, X } from "lucide-react-native";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, Pressable, ScrollView, Text, View } from "react-native";
import { Button } from "#/components/button";
import { EmptyState, Spinner } from "#/components/page";
import { Tabs } from "#/components/tabs";
import { webScreenHref } from "#/features/web/handoff";
import { errorMessage } from "#/lib/errors";
import { PullRefreshControl } from "#/lib/pull-refresh";
import { useTheme } from "#/lib/theme";
import { ArticleRow } from "./article-row";
import { NS, newsClient, useNewsSources, useNewsTags } from "./data";
import { SourceIcon } from "./parts";

const PAGE_SIZE = 20;

/** Changes the list's filters in the route (`undefined` lifts one). */
const setFilters = (change: Partial<Record<keyof NewsParams, string | undefined>>) =>
  router.setParams(change);

/**
 * `/news`: articles ranked for the reader (or newest first), with tags as
 * filter chips. The order and the filters are the route's parameters, as on
 * the web, so a link to a filtered list opens it here.
 */
export function NewsScreen({ params }: { params: NewsParams }) {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const list = useInfiniteQuery(newsQueries.list(newsClient, params, PAGE_SIZE));
  const tags = useNewsTags();
  const articles = list.data?.pages.flatMap((page) => page.articles) ?? [];
  const { filtered, narrowed, recommended } = listShape(params, list.data?.pages[0]);

  return (
    <View className="flex-1 bg-bg" testID="news">
      <Header />
      <FlatList
        data={list.isSuccess ? articles : []}
        keyExtractor={(article) => article.id}
        renderItem={({ item }) => (
          <View className="px-4 pb-3">
            <ArticleRow article={item} />
          </View>
        )}
        ListHeaderComponent={
          <Filters params={params} recommended={recommended} filtered={filtered} />
        }
        ListEmptyComponent={
          list.isPending ? (
            <Spinner />
          ) : list.isError ? (
            <EmptyState
              emoji="🌀"
              title={errorMessage(list.error, { namespace: NS })}
              action={
                <Button
                  testID="news-retry"
                  size="sm"
                  variant="secondary"
                  icon={<RotateCw size={16} color={colors.ink} />}
                  onPress={() => void list.refetch()}
                >
                  {t("retry")}
                </Button>
              }
            />
          ) : narrowed ? (
            <EmptyState
              emoji="🗞️"
              title={t("empty.filteredTitle")}
              body={t("empty.filteredBody")}
              action={
                <Button
                  testID="news-clear-filters"
                  onPress={() => setFilters({ tag: undefined, source: undefined, lang: undefined })}
                >
                  {t("empty.clear")}
                </Button>
              }
            />
          ) : (
            <EmptyState emoji="📰" title={t("empty.title")} body={t("empty.body")} />
          )
        }
        ListFooterComponent={list.isFetchingNextPage ? <Spinner /> : <View className="h-8" />}
        onEndReached={() => {
          if (list.hasNextPage && !list.isFetchingNextPage) void list.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        refreshControl={
          <PullRefreshControl refresh={() => Promise.all([list.refetch(), tags.refetch()])} />
        }
      />
    </View>
  );
}

/** The ways out of the list: the announcements, the reader's interests and the sources. */
function Header() {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  // The same options from one render to the next: new ones are set on the navigator each time.
  const options = useMemo(() => {
    const links = [
      {
        id: "announcements",
        label: t("header.announcements"),
        Icon: Megaphone,
        href: webScreenHref("/announcements"),
      },
      {
        id: "interests",
        label: t("header.interests"),
        Icon: SlidersHorizontal,
        href: webScreenHref("/news/interests"),
      },
      { id: "sources", label: t("header.sources"), Icon: Rss, href: "/news/sources" },
    ];
    return {
      headerRight: () => (
        <View className="flex-row items-center">
          {links.map(({ id, label, Icon, href }) => (
            <Pressable
              key={id}
              testID={`news-${id}`}
              accessibilityRole="button"
              accessibilityLabel={label}
              onPress={() => router.push(href as never)}
              className="p-2"
            >
              <Icon size={22} color={colors.ink} />
            </Pressable>
          ))}
        </View>
      ),
    };
  }, [t, colors]);
  return <Stack.Screen options={options} />;
}

const chip = "h-9 shrink-0 flex-row items-center gap-1.5 rounded-full border-2 px-3.5";
const chipOff = "border-line bg-surface";
const chipOn = "border-ink bg-ink";

/** The order, the active source and language, and the tag chips. */
function Filters({
  params,
  recommended,
  filtered,
}: {
  params: NewsParams;
  recommended: boolean;
  filtered: boolean;
}) {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const tags = useNewsTags();
  const sources = useNewsSources();
  const source = params.source
    ? sources.data?.sources.find((candidate) => candidate.id === params.source)
    : undefined;
  const chips = tagChips(params.tag, tags.data);
  const languages = sourceLanguages(sources.data?.sources);
  const label = (on: boolean) => `text-sm font-bold ${on ? "text-surface" : "text-ink-soft"}`;

  return (
    <View className="gap-3 px-4 pt-3 pb-4">
      <View className="flex-row flex-wrap items-center gap-2">
        <Tabs
          testID="news-order"
          items={[
            { value: "recommended", label: t("order.recommended") },
            { value: "latest", label: t("order.latest") },
          ]}
          value={recommended ? "recommended" : "latest"}
          // Choosing an order starts over from the whole list: filtered lists only come newest first.
          onChange={(order) =>
            setFilters(
              order === "latest"
                ? { order: "latest" }
                : { order: undefined, tag: undefined, source: undefined },
            )
          }
        />
        {source && (
          <View testID="news-source-filter" className={`${chip} ${chipOn} pr-1`}>
            <SourceIcon source={source} />
            <Text numberOfLines={1} className={`max-w-40 ${label(true)}`}>
              {source.name}
            </Text>
            <Pressable
              testID="news-source-clear"
              accessibilityRole="button"
              accessibilityLabel={t("filters.clearSource")}
              hitSlop={6}
              onPress={() => setFilters({ source: undefined })}
              className="size-6 items-center justify-center rounded-full"
            >
              <X size={14} color={colors.surface} />
            </Pressable>
          </View>
        )}
        {languages.length > 1 && (
          <View accessibilityLabel={t("filters.language")} className="flex-row gap-1">
            {languages.map((language) => {
              const active = params.lang === language;
              return (
                <Pressable
                  key={language}
                  testID={`news-lang-${language}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setFilters({ lang: active ? undefined : language })}
                  className={`${chip} h-8 px-2.5 ${active ? chipOn : chipOff}`}
                >
                  <Text className={`uppercase ${label(active)}`}>{language}</Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
      {filtered && !recommended && (
        <Text className="text-xs font-bold text-ink-faint">{t("order.filteredHint")}</Text>
      )}
      {chips.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          accessibilityLabel={t("filters.tags")}
          className="-mx-4"
          contentContainerClassName="gap-2 px-4"
        >
          {/* Tapping the applied tag lifts it. */}
          <Pressable
            testID="news-tag-all"
            accessibilityRole="button"
            accessibilityState={{ selected: !params.tag }}
            onPress={() => setFilters({ tag: undefined })}
            className={`${chip} ${params.tag ? chipOff : chipOn}`}
          >
            <Text className={label(!params.tag)}>{t("filters.allTags")}</Text>
          </Pressable>
          {chips.map(({ tag, interest }) => {
            const active = params.tag === tag;
            return (
              <Pressable
                key={tag}
                testID={`news-chip-${tag}`}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={interest ? `#${tag} ${t("filters.interest")}` : undefined}
                onPress={() => setFilters({ tag: active ? undefined : tag })}
                className={`${chip} ${active ? chipOn : chipOff}`}
              >
                {interest && (
                  <Heart
                    size={14}
                    color={active ? colors.surface : colors.pink}
                    fill={active ? colors.surface : colors.pink}
                  />
                )}
                <Text className={label(active)}>#{tag}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}
