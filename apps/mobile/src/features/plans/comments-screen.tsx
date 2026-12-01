import { useMutation, useQueryClient } from "@tanstack/react-query";
import { common, engagement, type plans, toMillis } from "@tokuly/api";
import { engagementKeys, type Subject } from "@tokuly/core/engagement";
import { compactAge } from "@tokuly/core/format";
import { nameOf, planKeys } from "@tokuly/core/plans";
import { Send, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { IconButton } from "#/components/icon-button";
import { EmptyState, Page, Spinner } from "#/components/page";
import { Tabs } from "#/components/tabs";
import { TextField } from "#/components/text-field";
import { commentsKey, useComments } from "#/features/engagement/data";
import { useTheme } from "#/lib/theme";
import { asCommenter, showPlanError } from "./actions";
import { usePlan } from "./data";
import { PlanMissing } from "./parts";

const MAX_COMMENT = 1000;

type Order = "top" | "new";
const ORDERS: Record<Order, engagement.CommentSort> = {
  top: engagement.CommentSort.TOP,
  new: engagement.CommentSort.NEWEST,
};

/**
 * The comments of a plan, for the people in it: top or newest first, a field
 * to write one while the plan takes them, and deleting what the viewer may
 * delete (their own; everything, for the host).
 */
export function PlanCommentsScreen({ planId }: { planId: string }) {
  const { data: plan, isPending, isError } = usePlan(planId);
  if (isPending) return <Spinner />;
  if (isError || !plan) return <PlanMissing />;
  return <Comments plan={plan} />;
}

function Comments({ plan }: { plan: plans.Plan }) {
  const { t, i18n } = useTranslation(["mobile", "plans"]);
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const subject: Subject = { type: common.SubjectType.PLAN, id: plan.id };
  const [order, setOrder] = useState<Order>("top");
  const [text, setText] = useState("");
  const thread = useComments(subject, true, ORDERS[order]);
  const first = thread.data?.pages[0];
  const open = first?.commentsEnabled ?? true;
  const comments = thread.data?.pages.flatMap((page) => page.comments) ?? [];

  const reread = () => {
    void queryClient.invalidateQueries({ queryKey: commentsKey(subject) });
    void queryClient.invalidateQueries({ queryKey: engagementKeys.subject(subject) });
    // The plan's row counts its comments.
    void queryClient.invalidateQueries({ queryKey: planKeys.plan(plan.id) });
  };
  const post = useMutation({
    mutationFn: (body: string) =>
      asCommenter((service) => service.createComment({ subject, text: body })),
    onSuccess: (response) => {
      if (!response) return;
      setText("");
      reread();
    },
    onError: showPlanError,
  });
  const remove = useMutation({
    mutationFn: (comment: engagement.Comment) =>
      asCommenter((service) => service.deleteComment({ commentId: comment.id })),
    onSuccess: (response) => {
      if (response) reread();
    },
    onError: showPlanError,
  });
  const confirmRemove = (comment: engagement.Comment) =>
    Alert.alert(t("mobile:plans.commentDeleteTitle"), comment.text, [
      { text: t("common:actions.cancel"), style: "cancel" },
      {
        text: t("mobile:plans.commentDeleteConfirm"),
        style: "destructive",
        onPress: () => remove.mutate(comment),
      },
    ]);
  const send = () => {
    const body = text.trim();
    if (body && !post.isPending) post.mutate(body);
  };

  return (
    <Page testID="comments-screen" refresh={() => thread.refetch()}>
      <Tabs<Order>
        testID="comments-order"
        value={order}
        onChange={setOrder}
        items={[
          { value: "top", label: t("mobile:plans.commentsTop") },
          { value: "new", label: t("mobile:plans.commentsNew") },
        ]}
      />

      {thread.data && !open ? (
        <Text
          testID="comments-off"
          className="rounded-2xl bg-surface-2 px-4 py-3 text-sm font-bold text-ink-soft"
        >
          {t("mobile:plans.commentsOff")}
        </Text>
      ) : (
        <View className="flex-row items-end gap-2">
          <View className="flex-1">
            <TextField
              testID="comment-input"
              labelTestID="comment-input-label"
              label={t("mobile:plans.commentsTitle")}
              placeholder={t("mobile:plans.commentPlaceholder")}
              value={text}
              maxLength={MAX_COMMENT}
              multiline
              onChangeText={setText}
            />
          </View>
          <Button
            testID="comment-send"
            accessibilityLabel={t("mobile:plans.commentSend")}
            loading={post.isPending}
            disabled={!text.trim()}
            icon={<Send size={18} color={colors["on-brand"]} />}
            onPress={send}
          >
            {t("mobile:plans.commentSend")}
          </Button>
        </View>
      )}

      {thread.isPending ? (
        <Spinner />
      ) : comments.length === 0 ? (
        open && <EmptyState emoji="💬" title={t("mobile:plans.commentsNone")} />
      ) : (
        <View className="overflow-hidden rounded-card bg-surface">
          {comments.map((comment) => {
            const author = comment.author?.user;
            const who = comment.author?.channel?.name ?? nameOf(author);
            return (
              <View
                key={comment.id}
                testID={`comment-${comment.id}`}
                className="flex-row gap-3 border-b border-line px-4 py-3"
              >
                <Avatar user={author} size="sm" />
                <View className="flex-1 gap-0.5">
                  <Text className="text-xs font-black text-ink-soft">
                    {who} · {compactAge(i18n, toMillis(comment.createdAt))}
                  </Text>
                  <Text className="text-base leading-6 text-ink">{comment.text}</Text>
                </View>
                {comment.viewer?.canDelete && (
                  <IconButton
                    testID={`comment-delete-${comment.id}`}
                    label={t("mobile:plans.commentDelete", { name: who })}
                    icon={<Trash2 size={18} color={colors["ink-faint"]} />}
                    onPress={() => confirmRemove(comment)}
                  />
                )}
              </View>
            );
          })}
        </View>
      )}
      {thread.hasNextPage && (
        <Button
          variant="secondary"
          loading={thread.isFetchingNextPage}
          onPress={() => void thread.fetchNextPage()}
        >
          {t("mobile:plans.more")}
        </Button>
      )}
    </Page>
  );
}
