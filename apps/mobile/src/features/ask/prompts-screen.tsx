import { useInfiniteQuery } from "@tanstack/react-query";
import { promptQueries } from "@tokuly/core/ask";
import { router } from "expo-router";
import { Plus } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "#/components/button";
import { EmptyState, Spinner } from "#/components/page";
import { PullRefreshControl } from "#/lib/pull-refresh";
import { useTheme } from "#/lib/theme";
import { promptClient } from "./data";
import { MoreButton } from "./parts";
import { PromptCard } from "./prompt-card";

/**
 * `/ask/prompts`: お題. The prompts friends are collecting responses for,
 * and the viewer's own, with making a new one.
 */
export function PromptsScreen() {
  const { t } = useTranslation("ask");
  const { colors } = useTheme();
  const friends = useInfiniteQuery(promptQueries.friends(promptClient));
  const mine = useInfiniteQuery(promptQueries.of(promptClient, ""));
  const friendPrompts = friends.data?.pages.flatMap((page) => page.prompts) ?? [];
  const myPrompts = mine.data?.pages.flatMap((page) => page.prompts) ?? [];
  const create = () => router.push("/ask/new-prompt");
  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <ScrollView
        testID="ask-prompts"
        contentContainerClassName="gap-4 px-4 pt-4 pb-12"
        refreshControl={
          <PullRefreshControl
            refresh={async () => {
              await Promise.all([friends.refetch(), mine.refetch()]);
            }}
          />
        }
      >
        <Text className="px-1 text-sm text-ink-soft">{t("prompts.lead")}</Text>
        <Button
          testID="prompts-create"
          icon={<Plus size={18} color={colors["on-brand"]} />}
          onPress={create}
        >
          {t("prompts.create")}
        </Button>
        <View className="gap-3">
          <Text className="px-1 text-lg font-black text-ink">{t("prompts.friends")}</Text>
          {friends.isPending ? (
            <Spinner />
          ) : friendPrompts.length === 0 ? (
            <Text className="rounded-card bg-surface px-4 py-6 text-center text-sm font-bold text-ink-soft">
              {`🍃 ${t("prompts.friendsEmpty")}`}
            </Text>
          ) : (
            <>
              {friendPrompts.map((prompt) => (
                <PromptCard key={prompt.id} prompt={prompt} />
              ))}
              <MoreButton query={friends} />
            </>
          )}
        </View>
        <View className="gap-3">
          <Text className="px-1 text-lg font-black text-ink">{t("prompts.mine")}</Text>
          {mine.isPending ? (
            <Spinner />
          ) : myPrompts.length === 0 ? (
            <EmptyState
              emoji="💭"
              title={t("prompts.mineEmpty")}
              body={t("prompts.mineEmptyBody")}
            />
          ) : (
            <>
              {myPrompts.map((prompt) => (
                <PromptCard key={prompt.id} prompt={prompt} mine />
              ))}
              <MoreButton query={mine} />
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
