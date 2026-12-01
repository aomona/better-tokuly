import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { ChevronRight, ExternalLink } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, Text, View } from "react-native";
import { EmptyState, ErrorNote, Spinner } from "#/components/page";
import { errorMessage } from "#/lib/errors";
import { PullRefreshControl } from "#/lib/pull-refresh";
import { useTheme } from "#/lib/theme";
import { NS, useNewsSources } from "./data";
import { newsHref, SourceIcon } from "./parts";

/** `/news/sources`: where the articles come from. A source opens the list filtered to it. */
export function SourcesScreen() {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const sources = useNewsSources();
  const list = sources.data?.sources ?? [];
  return (
    <ScrollView
      testID="news-sources"
      className="flex-1 bg-bg"
      contentContainerClassName="gap-2 px-4 pt-4 pb-12"
      refreshControl={<PullRefreshControl refresh={() => sources.refetch()} />}
    >
      <Text className="mb-2 px-1 text-sm leading-5 text-ink-soft">{t("sources.lead")}</Text>
      {sources.isPending ? (
        <Spinner />
      ) : sources.isError ? (
        <ErrorNote>{errorMessage(sources.error, { namespace: NS })}</ErrorNote>
      ) : list.length === 0 ? (
        <EmptyState emoji="📡" title={t("sources.empty")} body={t("sources.emptyBody")} />
      ) : (
        list.map((source) => (
          <View
            key={source.id}
            className="flex-row items-center gap-1 rounded-2xl border-2 border-line bg-surface pr-2"
          >
            <Pressable
              testID={`news-source-${source.id}`}
              accessibilityRole="link"
              onPress={() => router.push(newsHref({ source: source.id }) as never)}
              className="min-w-0 flex-1 flex-row items-center gap-3 p-3"
            >
              <View className="size-11 items-center justify-center rounded-[14px] bg-surface-2">
                <SourceIcon source={source} size={24} />
              </View>
              <View className="min-w-0 flex-1">
                <Text numberOfLines={1} className="font-black text-ink">
                  {source.name}
                </Text>
                <Text numberOfLines={1} className="text-xs text-ink-soft">
                  {source.language ? `${source.language.toUpperCase()}  ` : ""}
                  {source.siteUrl.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
                </Text>
              </View>
              <ChevronRight size={20} color={colors["ink-faint"]} />
            </Pressable>
            {/^https?:\/\//.test(source.siteUrl) && (
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={t("sources.openSite", { name: source.name })}
                onPress={() => void WebBrowser.openBrowserAsync(source.siteUrl)}
                className="size-9 items-center justify-center rounded-full"
              >
                <ExternalLink size={16} color={colors["ink-soft"]} />
              </Pressable>
            )}
          </View>
        ))
      )}
    </ScrollView>
  );
}
