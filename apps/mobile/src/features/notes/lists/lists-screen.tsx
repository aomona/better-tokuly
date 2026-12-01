import { useQueryClient } from "@tanstack/react-query";
import { listKeys } from "@tokuly/core/notes";
import { router } from "expo-router";
import { ListPlus, Plus } from "lucide-react-native";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "#/components/button";
import { EmptyState, Spinner } from "#/components/page";
import { Tabs } from "#/components/tabs";
import { errorMessage } from "#/lib/errors";
import { PullRefreshControl } from "#/lib/pull-refresh";
import { useTheme } from "#/lib/theme";
import { useFollowedLists, useLists, useListsContainingMe } from "./data";
import { ListCard } from "./list-card";
import { ListEditor } from "./list-editor";

type ListsTab = "mine" | "followed" | "containing";

const NS = { namespace: "notelists" };

/** `/notes/lists`: the viewer's lists, the lists they follow, and the public lists they are on. */
export function ListsScreen() {
  const { t } = useTranslation("notelists");
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<ListsTab>("mine");
  const [creating, setCreating] = useState(false);
  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <ScrollView
        testID="lists-screen"
        contentContainerClassName="gap-3 px-4 pt-4 pb-12"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <PullRefreshControl
            refresh={() => queryClient.invalidateQueries({ queryKey: listKeys.all })}
          />
        }
      >
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("lists.lead")}</Text>
        <View className="flex-row items-center justify-between gap-2">
          <Tabs
            testID="lists-tab"
            value={tab}
            onChange={setTab}
            items={[
              { value: "mine", label: t("lists.tabs.mine") },
              { value: "followed", label: t("lists.tabs.followed") },
              { value: "containing", label: t("lists.tabs.containing") },
            ]}
          />
          <Button
            testID="lists-new"
            size="sm"
            icon={<Plus size={16} color={colors["on-brand"]} />}
            onPress={() => setCreating(true)}
          >
            {t("lists.new")}
          </Button>
        </View>
        {tab === "mine" && <MyLists onCreate={() => setCreating(true)} />}
        {tab === "followed" && <FollowedLists />}
        {tab === "containing" && <ListsWithMe />}
      </ScrollView>
      {creating && (
        <ListEditor
          onClose={() => setCreating(false)}
          onSaved={(list) => router.push(`/notes/lists/${list.id}`)}
        />
      )}
    </SafeAreaView>
  );
}

function MyLists({ onCreate }: { onCreate(): void }) {
  const { t } = useTranslation("notelists");
  const { colors } = useTheme();
  const lists = useLists();
  if (lists.isPending) return <Spinner />;
  if (lists.isError) return <EmptyState emoji="😵" title={errorMessage(lists.error, NS)} />;
  if (lists.data.length === 0)
    return (
      <EmptyState
        emoji="📋"
        title={t("lists.empty.mine")}
        body={t("lists.empty.mineBody")}
        action={
          <Button
            testID="lists-create"
            icon={<ListPlus size={18} color={colors["on-brand"]} />}
            onPress={onCreate}
          >
            {t("lists.create")}
          </Button>
        }
      />
    );
  return (
    <>
      {lists.data.map((list) => (
        <ListCard key={list.id} list={list} />
      ))}
    </>
  );
}

/** Lists of other people, a page at a time, each with whose it is. */
function PagedLists({
  query,
  empty,
}: {
  query: ReturnType<typeof useFollowedLists> | ReturnType<typeof useListsContainingMe>;
  empty: ReactNode;
}) {
  const { t } = useTranslation("notelists");
  if (query.isPending) return <Spinner />;
  if (query.isError) return <EmptyState emoji="😵" title={errorMessage(query.error, NS)} />;
  const lists = query.data.pages.flatMap((page) => page.lists);
  if (lists.length === 0) return empty;
  return (
    <>
      {lists.map((list) => (
        <ListCard key={list.id} list={list} showOwner />
      ))}
      {query.hasNextPage && (
        <Button
          variant="ghost"
          loading={query.isFetchingNextPage}
          onPress={() => void query.fetchNextPage()}
        >
          {t("common:actions.more")}
        </Button>
      )}
    </>
  );
}

function FollowedLists() {
  const { t } = useTranslation("notelists");
  return (
    <PagedLists
      query={useFollowedLists()}
      empty={
        <EmptyState
          emoji="🔭"
          title={t("lists.empty.followed")}
          body={t("lists.empty.followedBody")}
        />
      }
    />
  );
}

function ListsWithMe() {
  const { t } = useTranslation("notelists");
  return (
    <PagedLists
      query={useListsContainingMe()}
      empty={
        <EmptyState
          emoji="🫶"
          title={t("lists.empty.containing")}
          body={t("lists.empty.containingBody")}
        />
      }
    />
  );
}
