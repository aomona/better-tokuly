import { FlashList } from "@shopify/flash-list";
import type { notes } from "@tokuly/api";
import { router } from "expo-router";
import { Globe, Lock, MoreHorizontal, UserPlus, X } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, Text, View } from "react-native";
import { ActionSheet, type SheetAction } from "#/components/action-sheet";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { IconButton } from "#/components/icon-button";
import { EmptyState, Spinner } from "#/components/page";
import { Tabs } from "#/components/tabs";
import { useMe } from "#/features/session/store";
import { errorMessage } from "#/lib/errors";
import { usePullRefresh } from "#/lib/pull-refresh";
import { sticker, useTheme } from "#/lib/theme";
import { useList } from "../data";
import { Timeline } from "../timeline";
import { useDropList, useFollowList, useRemoveMember } from "./actions";
import { AddMembers } from "./add-members";
import { useListMembers } from "./data";
import { ListEditor } from "./list-editor";

type ListTab = "timeline" | "members";

const NS = { namespace: "notelists" };

/** `/notes/lists/<id>`: a list's timeline and members; its owner manages it, others follow or leave it. */
export function ListScreen({ listId }: { listId: string }) {
  const { t } = useTranslation("notelists");
  const myId = useMe()?.user?.id;
  const [tab, setTab] = useState<ListTab>("timeline");
  const query = useList(listId);
  const list = query.data;
  if (query.isError || list === null)
    return (
      <EmptyState
        emoji="🫥"
        title={query.isError ? errorMessage(query.error, NS) : t("list.notFound")}
      />
    );
  if (!list) return <Spinner />;
  const own = Boolean(myId && list.owner?.id === myId);
  const header = <ListHeader list={list} own={own} tab={tab} onTab={setTab} />;
  return (
    <View className="flex-1 bg-bg" testID="list-screen">
      {tab === "timeline" ? (
        <Timeline
          source={{ kind: "list", listId }}
          empty={{ emoji: "📭", title: t("list.emptyTimeline"), body: t("list.emptyTimelineBody") }}
          header={header}
        />
      ) : (
        <Members list={list} own={own} header={header} />
      )}
    </View>
  );
}

/** The list's card with its follow button and menu, and the tabs under it. */
function ListHeader({
  list,
  own,
  tab,
  onTab,
}: {
  list: notes.NoteList;
  own: boolean;
  tab: ListTab;
  onTab(tab: ListTab): void;
}) {
  const { t } = useTranslation("notelists");
  const { colors } = useTheme();
  const follow = useFollowList(list);
  const Icon = list.public ? Globe : Lock;
  const owner = list.owner?.displayName || (list.owner && `@${list.owner.handle}`);
  return (
    <View className="gap-3 px-4 pt-3 pb-2">
      <View className="gap-3 rounded-card bg-surface p-4" style={sticker(colors, "md")}>
        <View className="flex-row items-center gap-3">
          <View className="size-12 items-center justify-center rounded-2xl border-2 border-ink bg-sky">
            <Icon size={22} color={colors.ink} />
          </View>
          <View className="min-w-0 flex-1">
            <Text numberOfLines={1} className="text-lg font-black text-ink">
              {list.name}
            </Text>
            <Text
              testID="list-counts"
              numberOfLines={1}
              className="text-sm font-bold text-ink-soft"
            >
              {[
                list.public ? t("lists.public") : t("lists.private"),
                t("lists.members", { count: list.memberCount }),
                list.public ? t("lists.followers", { count: list.followerCount }) : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </View>
          {!own && list.public && (
            <Button
              testID="list-follow"
              size="sm"
              variant={list.following ? "secondary" : "lime"}
              loading={follow.isPending}
              onPress={() => follow.mutate()}
            >
              {list.following ? t("list.following") : t("list.follow")}
            </Button>
          )}
          <ListMenu list={list} own={own} />
        </View>
        {list.description ? <Text className="text-sm text-ink">{list.description}</Text> : null}
        {!own && list.owner && (
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push(`/u/${list.owner?.handle}`)}
            className="flex-row items-center gap-2"
          >
            <Avatar user={list.owner} size="xs" />
            <Text className="text-sm font-bold text-ink-soft">
              {t("lists.by", { name: owner })}
            </Text>
          </Pressable>
        )}
      </View>
      <Tabs
        testID="list-tab"
        value={tab}
        onChange={onTab}
        items={[
          { value: "timeline", label: t("list.tabs.timeline") },
          { value: "members", label: t("list.tabs.members") },
        ]}
      />
    </View>
  );
}

/** The card's "…" menu: edit and delete for the owner, leave for a member. */
function ListMenu({ list, own }: { list: notes.NoteList; own: boolean }) {
  const { t } = useTranslation("notelists");
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const drop = useDropList(list, (what) => {
    if (what === "delete") router.replace("/notes/lists");
  });
  const confirm = (what: "delete" | "leave") => {
    const key = what === "delete" ? "list.deleteConfirm" : "list.leaveConfirm";
    Alert.alert(t(`${key}.title`, { name: list.name }), t(`${key}.body`), [
      { text: t("common:actions.cancel"), style: "cancel" },
      { text: t(`${key}.confirm`), style: "destructive", onPress: () => drop.mutate(what) },
    ]);
  };
  const actions: SheetAction[] = own
    ? [
        { key: "edit", label: t("list.edit"), onPress: () => setEditing(true) },
        {
          key: "delete",
          label: t("list.delete"),
          destructive: true,
          onPress: () => confirm("delete"),
        },
      ]
    : list.isMember
      ? [
          {
            key: "leave",
            label: t("list.leave"),
            destructive: true,
            onPress: () => confirm("leave"),
          },
        ]
      : [];
  if (actions.length === 0) return null;
  return (
    <>
      <IconButton
        testID="list-menu"
        label={t("common:actions.more")}
        icon={<MoreHorizontal size={20} color={colors.ink} />}
        onPress={() => setOpen(true)}
      />
      <ActionSheet visible={open} actions={actions} onClose={() => setOpen(false)} />
      {editing && <ListEditor list={list} onSaved={() => {}} onClose={() => setEditing(false)} />}
    </>
  );
}

function Members({
  list,
  own,
  header,
}: {
  list: notes.NoteList;
  own: boolean;
  header: React.ReactElement;
}) {
  const { t } = useTranslation("notelists");
  const { colors } = useTheme();
  const [adding, setAdding] = useState(false);
  const members = useListMembers(list.id);
  const remove = useRemoveMember(list.id);
  const refresh = usePullRefresh(() => members.refetch());
  const rows = members.data?.pages.flatMap((page) => page.members) ?? [];
  return (
    <>
      <FlashList
        testID="list-members"
        data={rows}
        keyExtractor={(member) => member.id}
        ListHeaderComponent={
          <>
            {header}
            {own && (
              <View className="px-4 pb-2">
                <Button
                  testID="list-add-members"
                  variant="secondary"
                  icon={<UserPlus size={18} color={colors.ink} />}
                  onPress={() => setAdding(true)}
                >
                  {t("list.addMembers")}
                </Button>
              </View>
            )}
          </>
        }
        renderItem={({ item }) => (
          <View
            testID={`list-member-${item.handle}`}
            className="flex-row items-center border-b border-line bg-surface"
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push(`/u/${item.handle}`)}
              className="min-w-0 flex-1 flex-row items-center gap-3 px-4 py-3 active:bg-surface-2"
            >
              <Avatar user={item} />
              <View className="min-w-0 flex-1">
                <Text numberOfLines={1} className="font-black text-ink">
                  {item.displayName || `@${item.handle}`}
                </Text>
                <Text numberOfLines={1} className="text-sm text-ink-soft">
                  @{item.handle}
                </Text>
              </View>
            </Pressable>
            {own && (
              <IconButton
                testID={`list-member-${item.handle}-remove`}
                label={t("list.removeMember", { name: item.displayName || item.handle })}
                icon={<X size={18} color={colors["ink-soft"]} />}
                onPress={() => remove.mutate(item.id)}
              />
            )}
          </View>
        )}
        ListEmptyComponent={
          members.isPending ? (
            <Spinner />
          ) : (
            <EmptyState
              emoji="🌱"
              title={t("list.noMembers")}
              body={own ? t("list.noMembersBody") : undefined}
            />
          )
        }
        onEndReached={() => {
          if (members.hasNextPage && !members.isFetchingNextPage) void members.fetchNextPage();
        }}
        onRefresh={refresh.onRefresh}
        refreshing={refresh.refreshing}
      />
      {adding && <AddMembers list={list} onClose={() => setAdding(false)} />}
    </>
  );
}
