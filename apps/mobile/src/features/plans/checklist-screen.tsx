import { useMutation, useQueryClient } from "@tanstack/react-query";
import { plans } from "@tokuly/api";
import {
  CHECKLIST_KINDS,
  type ChecklistKindKey,
  canWork,
  checklistActions,
  checklistItems,
  mergeChecklist,
  nameOf,
  openItemCount,
  otherChecklistKind,
  planKeys,
  withMyChange,
} from "@tokuly/core/plans";
import { Check, Hand, MoreHorizontal, Plus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { ActionSheet, type SheetAction } from "#/components/action-sheet";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { IconButton } from "#/components/icon-button";
import { Page, Spinner } from "#/components/page";
import { Sheet } from "#/components/sheet";
import { Tabs } from "#/components/tabs";
import { TextField } from "#/components/text-field";
import { useMe } from "#/features/session/store";
import { INK_ON_BRIGHT, useTheme } from "#/lib/theme";
import { asViewer, showPlanError } from "./actions";
import { usePlan } from "./data";
import { PlanMissing } from "./parts";

const MAX_TEXT = 100;

/**
 * 持ち物 and やること of a plan, as on the web: what to bring and what to do,
 * who takes care of each item, and what is done. Ticks and claims show at
 * once; whoever is going (or hosts) can add, tick and take items on.
 */
export function PlanChecklistScreen({ planId }: { planId: string }) {
  const { data: plan, isPending, isError } = usePlan(planId);
  if (isPending) return <Spinner />;
  if (isError || !plan) return <PlanMissing />;
  return <Checklist plan={plan} />;
}

function Checklist({ plan }: { plan: plans.Plan }) {
  const { t } = useTranslation(["plans", "mobile"]);
  const { colors } = useTheme();
  const me = useMe();
  const myId = me?.user?.id ?? "";
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<ChecklistKindKey>("bring");
  const [text, setText] = useState("");
  const [menuFor, setMenuFor] = useState<plans.ChecklistItem>();
  const [editing, setEditing] = useState<{ item: plans.ChecklistItem; text: string }>();
  const allowed = canWork(plan);
  const people = new Map(
    plan.participants.map((participant) => [participant.user?.id ?? "", participant.user]),
  );

  const patch = (item: plans.ChecklistItem | undefined, removedId = "") =>
    queryClient.setQueryData<plans.Plan | null>(
      planKeys.plan(plan.id),
      (current) =>
        current && { ...current, checklist: mergeChecklist(current.checklist, item, removedId) },
    );
  const onError = (error: unknown) => {
    showPlanError(error);
    void queryClient.invalidateQueries({ queryKey: planKeys.plan(plan.id) });
  };

  const add = useMutation({
    mutationFn: () =>
      asViewer((service) =>
        service.addChecklistItem({
          planId: plan.id,
          kind: CHECKLIST_KINDS[kind],
          text: text.trim(),
        }),
      ),
    onSuccess: (response) => {
      if (!response) return;
      patch(response.item);
      setText("");
    },
    onError,
  });
  const update = useMutation({
    mutationFn: ({
      item,
      ...change
    }: {
      item: plans.ChecklistItem;
      text?: string;
      kind?: plans.ChecklistKind;
      claimed?: boolean;
      done?: boolean;
    }) => asViewer((service) => service.updateChecklistItem({ itemId: item.id, ...change })),
    onMutate: ({ item, claimed, done }) => {
      if (done !== undefined || claimed !== undefined)
        patch(withMyChange(item, { done, claimed }, myId));
    },
    onSuccess: (response) => {
      if (!response) return;
      patch(response.item);
      setEditing(undefined);
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: (item: plans.ChecklistItem) =>
      asViewer((service) => service.removeChecklistItem({ itemId: item.id })),
    onMutate: (item) => patch(undefined, item.id),
    onError,
  });

  const items = checklistItems(plan, kind);
  const actions = (item: plans.ChecklistItem): SheetAction[] =>
    checklistActions(plan, item, myId).map((action) => {
      switch (action) {
        case "release":
          return {
            key: "release",
            label: t("plans:checklist.release"),
            onPress: () => update.mutate({ item, claimed: false }),
          };
        case "edit":
          return {
            key: "edit",
            label: t("plans:checklist.edit"),
            onPress: () => setEditing({ item, text: item.text }),
          };
        case "move":
          return {
            key: "move",
            label:
              item.kind === plans.ChecklistKind.TODO
                ? t("plans:checklist.toBring")
                : t("plans:checklist.toTodo"),
            onPress: () => update.mutate({ item, kind: otherChecklistKind(item.kind) }),
          };
        default:
          return {
            key: "delete",
            label: t("plans:checklist.delete"),
            destructive: true,
            onPress: () => remove.mutate(item),
          };
      }
    });

  return (
    <Page testID="checklist-screen">
      <Tabs<ChecklistKindKey>
        testID="checklist-kind"
        value={kind}
        onChange={setKind}
        items={[
          {
            value: "bring",
            label: t("plans:checklist.bring"),
            badge: openItemCount(plan, "bring"),
          },
          { value: "todo", label: t("plans:checklist.todo"), badge: openItemCount(plan, "todo") },
        ]}
      />

      <View className="overflow-hidden rounded-card bg-surface">
        {items.length === 0 ? (
          <Text className="px-4 py-8 text-center text-sm font-bold text-ink-soft">
            {kind === "bring" ? t("plans:checklist.emptyBring") : t("plans:checklist.emptyTodo")}
          </Text>
        ) : (
          items.map((item) => {
            const claimer = item.claimedByUserId ? people.get(item.claimedByUserId) : undefined;
            const hasMenu = checklistActions(plan, item, myId).length > 0;
            return (
              <View
                key={item.id}
                testID={`checklist-item-${item.id}`}
                className="min-h-14 flex-row items-center gap-3 border-b border-line px-3 py-2"
              >
                <Pressable
                  testID={`checklist-tick-${item.id}`}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: item.done, disabled: !allowed }}
                  accessibilityLabel={t("plans:checklist.tick", { text: item.text })}
                  disabled={!allowed}
                  onPress={() => update.mutate({ item, done: !item.done })}
                  hitSlop={6}
                  className={`size-8 items-center justify-center rounded-xl border-[2.5px] ${
                    item.done ? "border-ink bg-lime" : "border-ink-faint bg-surface"
                  } ${allowed ? "" : "opacity-60"}`}
                >
                  {item.done && <Check size={18} strokeWidth={3.5} color={INK_ON_BRIGHT} />}
                </Pressable>
                <Text
                  className={`flex-1 text-base font-bold ${
                    item.done ? "text-ink-faint line-through" : "text-ink"
                  }`}
                >
                  {item.text}
                </Text>
                {claimer ? (
                  <View className="max-w-28 flex-row items-center gap-1.5 rounded-full bg-surface-2 py-1 pr-2.5 pl-1">
                    <Avatar user={claimer} size="xs" />
                    <Text numberOfLines={1} className="shrink text-xs font-black text-ink">
                      {item.claimedByUserId === myId ? t("plans:checklist.mine") : nameOf(claimer)}
                    </Text>
                  </View>
                ) : (
                  allowed &&
                  !item.done && (
                    <Button
                      testID={`checklist-claim-${item.id}`}
                      variant="secondary"
                      size="sm"
                      icon={<Hand size={14} color={colors.ink} />}
                      onPress={() => update.mutate({ item, claimed: true })}
                    >
                      {kind === "bring"
                        ? t("plans:checklist.claimBring")
                        : t("plans:checklist.claimTodo")}
                    </Button>
                  )
                )}
                {hasMenu && (
                  <IconButton
                    testID={`checklist-menu-${item.id}`}
                    label={t("plans:checklist.more", { text: item.text })}
                    icon={<MoreHorizontal size={20} color={colors["ink-soft"]} />}
                    onPress={() => setMenuFor(item)}
                  />
                )}
              </View>
            );
          })
        )}
      </View>

      {allowed ? (
        <View className="flex-row items-end gap-2">
          <View className="flex-1">
            <TextField
              testID="checklist-input"
              labelTestID="checklist-input-label"
              label={kind === "bring" ? t("plans:checklist.bring") : t("plans:checklist.todo")}
              placeholder={
                kind === "bring" ? t("plans:checklist.addBring") : t("plans:checklist.addTodo")
              }
              value={text}
              maxLength={MAX_TEXT}
              onChangeText={setText}
              returnKeyType="done"
              onSubmitEditing={() => text.trim() && add.mutate()}
            />
          </View>
          <Button
            testID="checklist-add"
            accessibilityLabel={t("plans:checklist.add")}
            loading={add.isPending}
            disabled={!text.trim()}
            icon={<Plus size={18} color={colors["on-brand"]} />}
            onPress={() => add.mutate()}
          >
            {t("plans:checklist.add")}
          </Button>
        </View>
      ) : (
        plan.status === plans.PlanStatus.ACTIVE && (
          <Text testID="checklist-going-only" className="px-1 text-xs font-bold text-ink-faint">
            {t("plans:checklist.goingOnly")}
          </Text>
        )
      )}

      <ActionSheet
        visible={Boolean(menuFor)}
        title={menuFor?.text ?? t("mobile:plans.itemMenu")}
        actions={menuFor ? actions(menuFor) : []}
        onClose={() => setMenuFor(undefined)}
      />
      <Sheet
        visible={Boolean(editing)}
        onClose={() => setEditing(undefined)}
        testID="checklist-edit-sheet"
      >
        <View className="gap-4 px-2 pb-2">
          <TextField
            testID="checklist-edit-input"
            label={t("plans:checklist.edit")}
            value={editing?.text ?? ""}
            maxLength={MAX_TEXT}
            onChangeText={(value) => editing && setEditing({ ...editing, text: value })}
          />
          <Button
            testID="checklist-edit-save"
            block
            loading={update.isPending}
            disabled={!editing?.text.trim()}
            onPress={() =>
              editing && update.mutate({ item: editing.item, text: editing.text.trim() })
            }
          >
            {t("plans:checklist.save")}
          </Button>
        </View>
      </Sheet>
    </Page>
  );
}
