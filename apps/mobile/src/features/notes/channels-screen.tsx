import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notes } from "@tokuly/api";
import {
  CHANNEL_COLORS,
  CHANNEL_DESCRIPTION_MAX,
  CHANNEL_NAME_MAX,
  type ChannelTab,
  channelQueries,
  refreshChannel,
  storeChannel,
} from "@tokuly/core/notes";
import { router } from "expo-router";
import { Check, Plus } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "#/components/button";
import { EmptyState, Page, Spinner } from "#/components/page";
import { TextField } from "#/components/text-field";
import { useMe } from "#/features/session/store";
import { api } from "#/lib/api";
import { errorMessage } from "#/lib/errors";
import { usePullRefresh } from "#/lib/pull-refresh";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { composeHref } from "./compose-href";
import { asAccount } from "./data";
import { NoteList } from "./note-list";

const channelClient = () => api().service(notes.NoteChannelService);
const NS = "channels";

/**
 * `/notes/channels`: the channel directory — featured, followed and
 * managed channels, searchable by name — and making one. The queries are
 * `@tokuly/core/notes`'s, as on the web.
 */
export function ChannelsScreen() {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const signedIn = Boolean(useMe()?.user);
  const [tab, setTab] = useState<ChannelTab>("featured");
  const [typed, setTyped] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQuery(typed.trim()), 300);
    return () => clearTimeout(timer);
  }, [typed]);
  const list = useInfiniteQuery(channelQueries.list(channelClient, tab, query));
  const rows = list.data?.pages.flatMap((page) => page.channels) ?? [];
  const tabs: ChannelTab[] = signedIn ? ["featured", "followed", "managed"] : ["featured"];
  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <ScrollView
        testID="channels"
        contentContainerClassName="gap-3 px-4 pt-4 pb-12"
        keyboardShouldPersistTaps="handled"
      >
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("lead")}</Text>
        <View className="flex-row items-center gap-2">
          <View className="flex-1">
            <TextInput
              testID="channels-search"
              accessibilityLabel={t("search")}
              placeholder={t("search")}
              placeholderTextColor={colors["ink-faint"]}
              value={typed}
              onChangeText={setTyped}
              className="h-11 rounded-full border-2 border-line bg-surface px-4 text-base text-ink"
            />
          </View>
          {signedIn && (
            <Button
              testID="channels-create"
              size="sm"
              icon={<Plus size={16} color={colors["on-brand"]} />}
              onPress={() => router.push("/notes/new-channel")}
            >
              {t("create")}
            </Button>
          )}
        </View>
        {tabs.length > 1 && (
          <View className="flex-row gap-2">
            {tabs.map((value) => {
              const on = value === tab;
              return (
                <Pressable
                  key={value}
                  testID={`channels-tab-${value}`}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  onPress={() => setTab(value)}
                  className={`h-9 justify-center rounded-full px-4 ${on ? "bg-ink" : "bg-surface"}`}
                  style={on ? sticker(colors, "sm") : undefined}
                >
                  <Text className={`font-bold ${on ? "text-surface" : "text-ink"}`}>
                    {t(`tabs.${value}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
        {list.isPending ? (
          <Spinner />
        ) : rows.length === 0 ? (
          <EmptyState
            emoji="📺"
            title={query ? t("empty.search", { query }) : t(`empty.${tab}`)}
            body={query ? undefined : t(`empty.${tab}Body`)}
          />
        ) : (
          <>
            {rows.map((channel) => (
              <Pressable
                key={channel.id}
                testID={`channel-${channel.id}`}
                accessibilityRole="button"
                onPress={() => router.push(`/notes/channels/${channel.id}`)}
                className="flex-row items-center gap-3 rounded-card bg-surface p-3"
                style={sticker(colors, "sm")}
              >
                <View
                  className="size-12 items-center justify-center rounded-2xl border-2 border-ink"
                  style={{ backgroundColor: channel.color || colors.brand }}
                >
                  <Text className="text-xl">📺</Text>
                </View>
                <View className="flex-1 gap-0.5">
                  <Text numberOfLines={1} className="font-black text-ink">
                    {channel.name}
                  </Text>
                  {channel.description ? (
                    <Text numberOfLines={1} className="text-sm text-ink-soft">
                      {channel.description}
                    </Text>
                  ) : null}
                  <Text className="text-xs font-bold text-ink-faint">
                    {[
                      t("followers", { count: Number(channel.followerCount) }),
                      channel.following ? t("following") : "",
                      channel.archived ? t("archived") : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </View>
              </Pressable>
            ))}
            {list.hasNextPage && (
              <Button
                variant="ghost"
                loading={list.isFetchingNextPage}
                onPress={() => void list.fetchNextPage()}
              >
                {t("mobile:ask.more")}
              </Button>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/**
 * `/notes/channels/<id>`: a channel — its name, colour, description and
 * counts, following it, posting into it — and its notes, the pinned ones
 * first. Its settings and moderation stay on the web.
 */
export function ChannelScreen({ channelId }: { channelId: string }) {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const signedIn = Boolean(useMe()?.user);
  const channel = useQuery(channelQueries.channel(channelClient, channelId));
  const timeline = useInfiniteQuery(channelQueries.timeline(channelClient, channelId));
  const pull = usePullRefresh(() => refreshChannel(queryClient, channelId));
  const follow = useMutation({
    mutationFn: (following: boolean) => {
      // Both requests as the account that tapped (taken before the first await).
      const client = channelClient();
      return asAccount(async () => {
        if (following) return (await client.followChannel({ channelId })).channel!;
        await client.unfollowChannel({ channelId });
        return (await client.getChannel({ channelId })).channel!;
      });
    },
    onSuccess: (updated, following) => {
      if (!updated) return;
      storeChannel(queryClient, updated);
      Alert.alert(t(following ? "followed" : "unfollowed"));
    },
    onError: (error) => Alert.alert(errorMessage(error, { namespace: "notes" })),
  });
  if (channel.isPending) return <Spinner />;
  const data = channel.data;
  if (channel.isError || !data)
    return <EmptyState emoji="📺" title={t("notFound")} body={t("notFoundBody")} />;
  const pages = timeline.data?.pages ?? [];
  const pinned = pages[0]?.pinned ?? [];
  const list = [
    ...pinned,
    ...pages.flatMap((page) => page.entries.flatMap((entry) => (entry.note ? [entry.note] : []))),
  ].filter((note, index, all) => all.findIndex((other) => other.id === note.id) === index);
  return (
    <View className="flex-1 bg-bg" testID="channel-screen">
      <NoteList
        notes={list}
        pending={timeline.isPending}
        empty={{
          emoji: "🫧",
          title: t("timelineEmpty"),
          body: data.archived ? undefined : t("timelineEmptyBody"),
        }}
        refreshing={pull.refreshing}
        onRefresh={pull.onRefresh}
        onEndReached={() => {
          if (timeline.hasNextPage && !timeline.isFetchingNextPage) void timeline.fetchNextPage();
        }}
        header={
          <View className="gap-3 px-4 pt-4 pb-3">
            <View
              className="gap-2 rounded-card p-4"
              style={[{ backgroundColor: data.color || colors.brand }, sticker(colors)]}
            >
              <Text className="text-2xl font-black" style={{ color: INK_ON_BRIGHT }}>
                {data.name}
              </Text>
              {data.description ? (
                <Text className="text-sm font-bold" style={{ color: INK_ON_BRIGHT }}>
                  {data.description}
                </Text>
              ) : null}
              <Text className="text-xs font-black" style={{ color: INK_ON_BRIGHT, opacity: 0.8 }}>
                {[
                  t("followers", { count: Number(data.followerCount) }),
                  t("noteCount", { count: Number(data.noteCount) }),
                  data.owner ? `${t("owner")}: @${data.owner.handle}` : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
            {data.archived ? (
              <Text className="rounded-2xl bg-surface-2 px-3 py-2 text-sm text-ink-soft">
                {t("archivedNotice")}
              </Text>
            ) : (
              signedIn && (
                <View className="flex-row gap-2">
                  <Button
                    testID="channel-follow"
                    size="sm"
                    variant={data.following ? "secondary" : "lime"}
                    loading={follow.isPending}
                    onPress={() => follow.mutate(!data.following)}
                  >
                    {data.following ? t("following") : t("follow")}
                  </Button>
                  <Button
                    testID="channel-post"
                    size="sm"
                    onPress={() => router.push(composeHref({ channel: channelId }))}
                  >
                    {t("post")}
                  </Button>
                </View>
              )
            )}
          </View>
        }
      />
    </View>
  );
}

/** `/notes/new-channel`: a channel's name, description and colour; it opens once made. */
export function NewChannelScreen() {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState("");
  const create = useMutation({
    mutationFn: () =>
      asAccount(
        async () =>
          (
            await channelClient().createChannel({
              name: name.trim(),
              description: description.trim(),
              color,
              bannerAssetId: "",
            })
          ).channel!,
      ),
    onSuccess: (channel) => {
      if (!channel) return;
      storeChannel(queryClient, channel);
      router.replace(`/notes/channels/${channel.id}`);
    },
    onError: (error) => Alert.alert(errorMessage(error, { namespace: "notes" })),
  });
  const swatch = (value: string, label: string) => {
    const on = value === color;
    return (
      <Pressable
        key={value || "default"}
        testID={`channel-color-${value.slice(1) || "default"}`}
        accessibilityRole="radio"
        accessibilityState={{ selected: on }}
        accessibilityLabel={label}
        onPress={() => setColor(value)}
        className={`size-11 items-center justify-center rounded-full border-2 ${on ? "border-ink" : "border-line"}`}
        style={{ backgroundColor: value || colors.brand }}
      >
        {on && <Check size={20} color={INK_ON_BRIGHT} />}
      </Pressable>
    );
  };
  return (
    <Page testID="new-channel">
      <TextField
        testID="channel-name"
        label={t("form.name")}
        placeholder={t("form.namePlaceholder")}
        value={name}
        maxLength={CHANNEL_NAME_MAX}
        onChangeText={setName}
        autoFocus
      />
      <TextField
        testID="channel-description"
        label={t("form.description")}
        placeholder={t("form.descriptionPlaceholder")}
        value={description}
        maxLength={CHANNEL_DESCRIPTION_MAX}
        multiline
        onChangeText={setDescription}
      />
      <View className="gap-1.5">
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("form.color")}</Text>
        <View className="flex-row flex-wrap gap-2">
          {swatch("", t("form.colorDefault"))}
          {CHANNEL_COLORS.map((value) => swatch(value, t("form.colorLabel", { color: value })))}
        </View>
      </View>
      <Button
        testID="channel-create"
        block
        size="lg"
        loading={create.isPending}
        disabled={name.trim() === ""}
        onPress={() => create.mutate()}
      >
        {t("form.create")}
      </Button>
    </Page>
  );
}
