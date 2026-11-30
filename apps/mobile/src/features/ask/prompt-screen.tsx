import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ask } from "@tokuly/api";
import {
  askKeys,
  charCount,
  promptQueries,
  QUESTION_MAX,
  RESPONSE_FILTERS,
  type ResponseTab,
  refreshPrompt,
  responseTabs,
  signature,
} from "@tokuly/core/ask";
import { router, useLocalSearchParams } from "expo-router";
import { MoreHorizontal } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ActionSheet } from "#/components/action-sheet";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { SwitchRow } from "#/components/form-rows";
import { EmptyState, Spinner } from "#/components/page";
import { useMe } from "#/features/session/store";
import { PullRefreshControl } from "#/lib/pull-refresh";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { asAccount, boxClient, promptClient } from "./data";
import { Age, Counter, MoreButton, Picture, ReportSheet, Sender, showAskError } from "./parts";
import { PromptState } from "./prompt-card";

/**
 * `/ask/p/[id]`: a prompt's page. Its owner reads the responses (anonymous
 * unless signed), publishes some for their friends and manages the rest;
 * friends respond once and read what was published. The rules are
 * `@tokuly/core/ask`'s, as on the web.
 */
export function PromptScreen() {
  const { id = "" } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation("ask");
  const me = useMe();
  const query = useQuery(promptQueries.prompt(promptClient, id));
  const prompt = query.data?.prompt;
  if (query.isPending) return <Spinner />;
  if (query.isError || !prompt?.owner)
    return (
      <EmptyState
        emoji="🍃"
        title={t("prompts.page.notFound")}
        body={t("prompts.page.notFoundBody")}
      />
    );
  return prompt.owner.id === me?.user?.id ? (
    <OwnerView prompt={prompt} />
  ) : (
    <FriendView prompt={prompt} myResponse={query.data?.myResponse} />
  );
}

/** The prompt itself: whose, how long it still takes responses, and the question. */
function PromptHeader({ prompt }: { prompt: ask.Prompt }) {
  const { t } = useTranslation("ask");
  const { colors } = useTheme();
  const owner = prompt.owner!;
  return (
    <View
      testID="prompt-header"
      className="gap-3 rounded-card bg-sun px-5 pt-4 pb-5"
      style={sticker(colors)}
    >
      <View className="flex-row items-center gap-2">
        <Avatar user={owner} size="xs" outlined />
        <Text
          numberOfLines={1}
          className="flex-1 text-sm font-black"
          style={{ color: INK_ON_BRIGHT }}
        >
          {t("prompts.by", { name: owner.displayName })}
        </Text>
        <PromptState prompt={prompt} />
      </View>
      <Text className="text-2xl font-black" style={{ color: INK_ON_BRIGHT }}>
        {prompt.emoji ? `${prompt.emoji} ${prompt.text}` : prompt.text}
      </Text>
    </View>
  );
}

// ───────────────────────────── The owner's side ─────────────────────────────

function OwnerView({ prompt }: { prompt: ask.Prompt }) {
  const { t } = useTranslation("ask");
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<ResponseTab>("received");
  const [menu, setMenu] = useState(false);
  const query = useInfiniteQuery(
    promptQueries.responses(promptClient, prompt.id, RESPONSE_FILTERS[tab]),
  );
  const responses = query.data?.pages.flatMap((page) => page.responses) ?? [];
  // Listing the received responses marks them seen: the counters elsewhere follow.
  const listedAt = tab === "received" ? query.dataUpdatedAt : 0;
  useEffect(() => {
    if (listedAt) void queryClient.invalidateQueries({ queryKey: askKeys.promptsAll });
  }, [listedAt, queryClient]);

  const close = () =>
    Alert.alert(t("prompts.page.confirmClose.title"), t("prompts.page.confirmClose.body"), [
      { text: t("common:actions.cancel"), style: "cancel" },
      {
        text: t("prompts.page.confirmClose.confirm"),
        onPress: () =>
          void asAccount(() => promptClient().closePrompt({ promptId: prompt.id }))
            .then((answer) => {
              if (!answer) return;
              refreshPrompt(queryClient, prompt.id);
              Alert.alert(t("prompts.page.closedToast"));
            })
            .catch(showAskError),
      },
    ]);
  const remove = () =>
    Alert.alert(t("prompts.page.confirmDelete.title"), t("prompts.page.confirmDelete.body"), [
      { text: t("common:actions.cancel"), style: "cancel" },
      {
        text: t("prompts.page.confirmDelete.confirm"),
        style: "destructive",
        onPress: () =>
          void asAccount(() => promptClient().deletePrompt({ promptId: prompt.id }))
            .then((answer) => {
              if (!answer) return;
              queryClient.removeQueries({ queryKey: askKeys.prompt(prompt.id) });
              void queryClient.invalidateQueries({ queryKey: askKeys.promptsAll });
              router.back();
            })
            .catch(showAskError),
      },
    ]);
  const emptyKey =
    tab === "received" ? "emptyReceived" : tab === "published" ? "emptyPublished" : "emptyHeld";

  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <ScrollView
        testID="prompt-owner"
        contentContainerClassName="gap-4 px-4 pt-4 pb-12"
        refreshControl={
          <PullRefreshControl refresh={() => refreshPrompt(queryClient, prompt.id)} />
        }
      >
        <PromptHeader prompt={prompt} />
        <View className="flex-row items-center gap-2">
          <Text className="flex-1 px-1 text-xs text-ink-soft">{`🔒 ${t("prompts.page.ownerNote")}`}</Text>
          <Pressable
            testID="prompt-menu"
            accessibilityRole="button"
            accessibilityLabel={t("inbox.actions.more")}
            onPress={() => setMenu(true)}
            className="size-9 items-center justify-center rounded-full"
          >
            <MoreHorizontal size={20} color={colors["ink-soft"]} />
          </Pressable>
        </View>
        <View className="flex-row gap-2">
          {responseTabs(prompt, tab).map((value) => {
            const on = value === tab;
            const badge =
              value === "received" ? prompt.unseenCount : value === "held" ? prompt.heldCount : 0;
            return (
              <Pressable
                key={value}
                testID={`prompt-tab-${value}`}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                onPress={() => setTab(value)}
                className={`h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-full ${on ? "bg-ink" : "bg-surface"}`}
                style={on ? sticker(colors, "sm") : undefined}
              >
                <Text className={`font-black ${on ? "text-surface" : "text-ink"}`}>
                  {t(`prompts.page.tabs.${value}`)}
                </Text>
                {badge > 0 && (
                  <Text className="overflow-hidden rounded-full bg-pink px-1.5 text-[11px] font-black text-white">
                    {String(badge)}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
        <View className="gap-3" testID="responses">
          {query.isPending ? (
            <Spinner />
          ) : responses.length === 0 ? (
            <EmptyState
              emoji={tab === "received" ? "📭" : tab === "published" ? "📌" : "🧹"}
              title={t(`prompts.page.${emptyKey}`)}
              body={tab === "held" ? undefined : t(`prompts.page.${emptyKey}Body`)}
            />
          ) : (
            <>
              {responses.map((response) => (
                <OwnerResponse key={response.id} response={response} />
              ))}
              <MoreButton query={query} />
            </>
          )}
        </View>
      </ScrollView>
      <ActionSheet
        visible={menu}
        onClose={() => setMenu(false)}
        actions={[
          ...(prompt.open
            ? [{ key: "prompt-close", label: t("prompts.page.close"), onPress: close }]
            : []),
          {
            key: "prompt-delete",
            label: t("prompts.page.delete"),
            destructive: true,
            onPress: remove,
          },
        ]}
      />
    </SafeAreaView>
  );
}

/** A response to the owner's prompt: who (unless anonymous), new, published, and what can be done with it. */
function OwnerResponse({ response }: { response: ask.PromptResponse }) {
  const { t } = useTranslation("ask");
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [menu, setMenu] = useState(false);
  const [reporting, setReporting] = useState(false);
  const refresh = () => refreshPrompt(queryClient, response.promptId);
  const publish = useMutation({
    mutationFn: (published: boolean) =>
      asAccount(() => promptClient().setResponsePublished({ responseId: response.id, published })),
    onSuccess: (answer) => answer && refresh(),
    onError: showAskError,
  });
  const release = useMutation({
    mutationFn: () => asAccount(() => promptClient().releaseResponse({ responseId: response.id })),
    onSuccess: (answer) => answer && refresh(),
    onError: showAskError,
  });
  const confirm = (
    title: string,
    body: string,
    label: string,
    run: () => Promise<unknown>,
    done: string,
  ) =>
    Alert.alert(title, body, [
      { text: t("common:actions.cancel"), style: "cancel" },
      {
        text: label,
        style: "destructive",
        onPress: () =>
          void asAccount(run)
            .then((answer) => {
              if (answer === undefined) return;
              refresh();
              Alert.alert(done);
            })
            .catch(showAskError),
      },
    ]);
  const block = () =>
    confirm(
      t("inbox.confirmBlock.title"),
      t("inbox.confirmBlock.body"),
      t("inbox.confirmBlock.confirm"),
      async () => {
        await boxClient().blockSender({ target: { case: "promptResponseId", value: response.id } });
        void queryClient.invalidateQueries({ queryKey: askKeys.blocks });
        return true;
      },
      t("inbox.toast.blocked"),
    );
  const remove = () =>
    confirm(
      t("prompts.page.confirmDeleteResponse.title"),
      t("prompts.page.confirmDeleteResponse.body"),
      t("prompts.page.confirmDeleteResponse.confirm"),
      () => promptClient().deleteResponse({ responseId: response.id }),
      t("prompts.page.responseDeleted"),
    );
  return (
    <View
      testID="response-row"
      className="gap-2 rounded-card bg-surface px-4 pt-3.5 pb-3"
      style={sticker(colors, "sm")}
    >
      <View className="flex-row items-center gap-2">
        <Sender anonymous={response.anonymous} user={response.responder} />
        {!response.seen && !response.held && (
          <Text className="overflow-hidden rounded-full bg-pink px-2 py-0.5 text-[11px] font-black text-white">
            {t("prompts.page.new")}
          </Text>
        )}
        {response.published && (
          <Text
            className="overflow-hidden rounded-full bg-lime px-2 py-0.5 text-[11px] font-black"
            style={{ color: INK_ON_BRIGHT }}
          >
            {`📌 ${t("prompts.page.publishedBadge")}`}
          </Text>
        )}
        <View className="flex-1" />
        <Age at={response.createdAt} />
      </View>
      <Text className="text-lg font-black text-ink">{response.text}</Text>
      <Picture image={response.image} />
      <View className="flex-row items-center gap-2">
        {response.held ? (
          <Button
            testID="response-release"
            size="sm"
            loading={release.isPending}
            onPress={() => release.mutate()}
          >
            {t("prompts.page.release")}
          </Button>
        ) : (
          <Button
            testID="response-publish"
            size="sm"
            variant={response.published ? "secondary" : "lime"}
            loading={publish.isPending}
            onPress={() => publish.mutate(!response.published)}
          >
            {response.published ? t("prompts.page.unpublish") : t("prompts.page.publish")}
          </Button>
        )}
        <View className="flex-1" />
        <Pressable
          testID="response-more"
          accessibilityRole="button"
          accessibilityLabel={t("inbox.actions.more")}
          onPress={() => setMenu(true)}
          className="size-9 items-center justify-center rounded-full"
        >
          <MoreHorizontal size={20} color={colors["ink-soft"]} />
        </Pressable>
      </View>
      <ActionSheet
        visible={menu}
        onClose={() => setMenu(false)}
        actions={[
          { key: "response-block", label: t("inbox.actions.block"), onPress: block },
          {
            key: "response-report",
            label: t("inbox.actions.report"),
            onPress: () => setReporting(true),
          },
          {
            key: "response-delete",
            label: t("inbox.actions.delete"),
            destructive: true,
            onPress: remove,
          },
        ]}
      />
      <ReportSheet
        questionId={reporting ? response.id : null}
        onClose={() => setReporting(false)}
      />
    </View>
  );
}

// ───────────────────────────── A friend's side ─────────────────────────────

function FriendView({
  prompt,
  myResponse,
}: {
  prompt: ask.Prompt;
  myResponse: ask.PromptResponse | undefined;
}) {
  const { t } = useTranslation("ask");
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [reporting, setReporting] = useState(false);
  const owner = prompt.owner!;
  const published = useInfiniteQuery(promptQueries.published(promptClient, prompt.id));
  const responses = published.data?.pages.flatMap((page) => page.responses) ?? [];
  return (
    <SafeAreaView edges={["bottom"]} className="flex-1 bg-bg">
      <ScrollView
        testID="prompt-friend"
        contentContainerClassName="gap-4 px-4 pt-4 pb-12"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <PullRefreshControl refresh={() => refreshPrompt(queryClient, prompt.id)} />
        }
      >
        <PromptHeader prompt={prompt} />
        {myResponse ? (
          <View
            testID="my-response"
            className="gap-1.5 rounded-card bg-surface p-4"
            style={sticker(colors, "sm")}
          >
            <Text className="text-sm font-black text-ink-soft">
              {`${myResponse.anonymous ? "🙈" : "🙋"} ${t("prompts.page.yourResponse")}`}
            </Text>
            <Text className="text-lg font-black text-ink">{myResponse.text}</Text>
            <Picture image={myResponse.image} />
            <Text className="text-xs text-ink-soft">
              {myResponse.published
                ? `📌 ${t("prompts.page.publishedBadge")}`
                : t("prompts.page.yourResponseNote", { name: owner.displayName })}
            </Text>
          </View>
        ) : prompt.canRespond ? (
          <RespondForm prompt={prompt} />
        ) : (
          !prompt.open && (
            <Text className="rounded-2xl bg-surface-2 px-4 py-3 text-sm font-bold text-ink-soft">
              {`🔒 ${t("prompts.page.closedNote")}`}
            </Text>
          )
        )}
        <Text className="px-1 text-lg font-black text-ink">{t("prompts.page.publishedTitle")}</Text>
        {published.isPending ? (
          <Spinner />
        ) : responses.length === 0 ? (
          <Text className="rounded-card bg-surface px-4 py-6 text-center text-sm font-bold text-ink-soft">
            {`🫧 ${t("prompts.page.publishedEmpty")}`}
          </Text>
        ) : (
          <View className="gap-3" testID="published-responses">
            {responses.map((response) => (
              <View
                key={response.id}
                className="gap-1.5 rounded-card bg-surface px-4 py-3.5"
                style={sticker(colors, "sm")}
              >
                <Sender anonymous={response.anonymous} user={response.responder} />
                <Text className="text-lg font-black text-ink">{response.text}</Text>
                <Picture image={response.image} />
              </View>
            ))}
            <MoreButton query={published} />
          </View>
        )}
        <Pressable
          testID="prompt-report"
          accessibilityRole="button"
          onPress={() => setReporting(true)}
        >
          <Text className="py-2 text-center text-xs font-bold text-ink-faint">
            {t("inbox.actions.report")}
          </Text>
        </Pressable>
      </ScrollView>
      <ReportSheet questionId={reporting ? prompt.id : null} onClose={() => setReporting(false)} />
    </SafeAreaView>
  );
}

/**
 * Responding to a friend's prompt: anonymous unless the responder signs (or
 * signing is the only way in), with a plain line about what the owner sees.
 * Pictures are the web's for now.
 */
function RespondForm({ prompt }: { prompt: ask.Prompt }) {
  const { t } = useTranslation("ask");
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [wantSigned, setWantSigned] = useState(false);
  // A prompt that stops hiding its responders while one is writing (read
  // again after its owner lost a friend) signs nothing by itself: the
  // responder keeps the choice, and sending waits until they sign.
  const [beganAnonymous] = useState(prompt.anonymousAvailable);
  const { choice, signed, allowed } = signature({
    allowSigned: true,
    anonymousAvailable: prompt.anonymousAvailable,
    beganAnonymous,
    wantSigned,
  });
  const length = charCount(text.trim());
  const name = prompt.owner?.displayName ?? "";
  const send = useMutation({
    mutationFn: () =>
      asAccount(() =>
        promptClient().respondToPrompt({
          promptId: prompt.id,
          text: text.trim(),
          signed,
          imageAssetId: "",
        }),
      ),
    onSuccess: (answer) => {
      if (!answer) return;
      Alert.alert(t("prompts.page.responded"));
      refreshPrompt(queryClient, prompt.id);
    },
    onError: showAskError,
  });
  return (
    <View className="gap-3 rounded-card bg-surface p-4" style={sticker(colors, "sm")}>
      <TextInput
        testID="prompt-response"
        accessibilityLabel={t("prompts.page.respondPlaceholder")}
        placeholder={t("prompts.page.respondPlaceholder")}
        placeholderTextColor={colors["ink-faint"]}
        value={text}
        onChangeText={setText}
        multiline
        textAlignVertical="top"
        className="min-h-24 rounded-control border-2 border-line bg-bg px-4 py-3 text-base text-ink"
      />
      <View className="items-end">
        <Counter text={text.trim()} max={QUESTION_MAX} />
      </View>
      {choice && (
        <SwitchRow
          testID="prompt-response-signed"
          label={t("askForm.signed")}
          value={wantSigned}
          onChange={setWantSigned}
        />
      )}
      {!prompt.anonymousAvailable && (
        <Text className="text-xs font-bold text-ink-soft">{t("askForm.signedOnly", { name })}</Text>
      )}
      {(signed || allowed) && (
        <Text className="text-xs text-ink-soft">
          {signed ? t("askForm.signedNote", { name }) : t("askForm.anonymousNote")}
        </Text>
      )}
      <Button
        testID="prompt-response-send"
        block
        loading={send.isPending}
        disabled={!allowed || length === 0 || length > QUESTION_MAX}
        onPress={() => send.mutate()}
      >
        {t("prompts.page.respondSubmit")}
      </Button>
    </View>
  );
}
