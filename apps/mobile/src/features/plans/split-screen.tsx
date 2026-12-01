import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type common, type plans, toMillis } from "@tokuly/api";
import { compactAge } from "@tokuly/core/format";
import { canEditExpense, canWork, formatMoney, myNet, nameOf, planKeys } from "@tokuly/core/plans";
import { ArrowRight, ChevronDown, ChevronUp, HandCoins, Plus, Undo2 } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { Page, Spinner } from "#/components/page";
import { useMe } from "#/features/session/store";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { asViewer, showPlanError } from "./actions";
import { useExpenses, usePlan, useSplit } from "./data";
import { ExpenseSheet } from "./expense-sheet";
import { PlanMissing } from "./parts";

/**
 * 割り勘 of a plan, as on the web: who paid what, where everyone stands, and
 * the fewest transfers that settle it. A transfer is marked as received by
 * the person who got the money (nobody declares their own debt paid), and
 * only they can take it back.
 */
export function PlanSplitScreen({ planId }: { planId: string }) {
  const { data: plan, isPending, isError } = usePlan(planId);
  if (isPending) return <Spinner />;
  if (isError || !plan) return <PlanMissing />;
  return <CostSplit plan={plan} />;
}

function CostSplit({ plan }: { plan: plans.Plan }) {
  const { t, i18n } = useTranslation(["plans", "mobile"]);
  const { colors } = useTheme();
  const me = useMe();
  const myId = me?.user?.id ?? "";
  const queryClient = useQueryClient();
  const expenses = useExpenses(plan.id);
  const split = useSplit(plan.id);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<plans.Expense>();
  const [showBalances, setShowBalances] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const people = new Map<string, common.UserSummary | undefined>(
    plan.participants.map((participant) => [participant.user?.id ?? "", participant.user]),
  );
  const name = (userId: string) =>
    userId === myId ? t("plans:split.you") : nameOf(people.get(userId));
  const money = (amount: bigint, currency: string) => formatMoney(amount, currency, i18n.language);
  const allowed = canWork(plan);
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: planKeys.split(plan.id) });
  };
  const onError = (error: unknown) => {
    showPlanError(error);
    // What is owed may have changed under the button.
    refresh();
  };

  const settle = useMutation({
    mutationFn: ({ transfer, currency }: { transfer: plans.Transfer; currency: string }) =>
      asViewer((service) =>
        service.settleTransfer({
          planId: plan.id,
          fromUserId: transfer.fromUserId,
          toUserId: transfer.toUserId,
          amount: transfer.amount,
          currency,
        }),
      ),
    onSuccess: (response) => {
      if (response) refresh();
    },
    onError,
  });
  const undo = useMutation({
    mutationFn: (settlement: plans.Settlement) =>
      asViewer((service) => service.removeSettlement({ settlementId: settlement.id })),
    onSuccess: (response) => {
      if (response) refresh();
    },
    onError,
  });

  const confirmReceived = (transfer: plans.Transfer, currency: string) =>
    Alert.alert(
      t("plans:split.receivedTitle"),
      t("plans:split.receivedBody", {
        name: name(transfer.fromUserId),
        amount: money(transfer.amount, currency),
      }),
      [
        { text: t("common:actions.cancel"), style: "cancel" },
        { text: t("plans:split.received"), onPress: () => settle.mutate({ transfer, currency }) },
      ],
    );
  const confirmUndo = (settlement: plans.Settlement) =>
    Alert.alert(
      t("plans:split.undoTitle"),
      t("plans:split.undoBody", {
        name: name(settlement.fromUserId),
        amount: money(settlement.amount, settlement.currency),
      }),
      [
        { text: t("common:actions.cancel"), style: "cancel" },
        {
          text: t("plans:split.undo"),
          style: "destructive",
          onPress: () => undo.mutate(settlement),
        },
      ],
    );

  const splits = split.data?.splits ?? [];
  const settlements = split.data?.settlements ?? [];
  const removed = split.data?.removedSettlements ?? [];
  const list = expenses.data ?? [];

  return (
    <Page testID="split-screen" refresh={() => Promise.all([expenses.refetch(), split.refetch()])}>
      {allowed && (
        <Button
          testID="split-add"
          block
          icon={<Plus size={18} color={colors["on-brand"]} />}
          onPress={() => setAdding(true)}
        >
          {t("plans:split.add")}
        </Button>
      )}

      {expenses.isPending || split.isPending ? (
        <Spinner />
      ) : list.length === 0 && settlements.length === 0 ? (
        <View testID="split-empty" className="items-center gap-1 rounded-card bg-surface px-4 py-8">
          <Text className="text-4xl leading-[52px]">🧾</Text>
          <Text className="font-black text-ink">{t("plans:split.empty")}</Text>
          <Text className="text-center text-sm text-ink-soft">
            {allowed ? t("plans:split.emptyBody") : t("plans:split.goingOnly")}
          </Text>
        </View>
      ) : (
        <>
          {splits.map((currencySplit) => {
            const net = myNet(currencySplit, myId);
            const currency = currencySplit.currency;
            return (
              <View
                key={currency}
                testID="split-summary"
                className="gap-3 rounded-card bg-surface p-4"
                style={sticker(colors)}
              >
                <View className="flex-row items-baseline justify-between gap-2">
                  <Text className="text-sm font-bold text-ink-soft">{t("plans:split.total")}</Text>
                  <Text className="text-2xl font-black text-ink">
                    {money(currencySplit.total, currency)}
                  </Text>
                </View>
                <View
                  className={`rounded-2xl px-3 py-2 ${
                    net > 0n ? "bg-lime" : net < 0n ? "bg-sun" : "bg-surface-2"
                  }`}
                >
                  <Text
                    testID="my-balance"
                    className={`text-center font-black ${net === 0n ? "text-ink-soft" : ""}`}
                    style={net === 0n ? undefined : { color: INK_ON_BRIGHT }}
                  >
                    {net > 0n
                      ? t("plans:split.youGet", { amount: money(net, currency) })
                      : net < 0n
                        ? t("plans:split.youOwe", { amount: money(-net, currency) })
                        : t("plans:split.even")}
                  </Text>
                </View>

                {currencySplit.transfers.length > 0
                  ? currencySplit.transfers.map((transfer) => (
                      <View
                        key={`${transfer.fromUserId}-${transfer.toUserId}`}
                        testID="transfer"
                        className="gap-2 rounded-2xl bg-surface-2 px-3 py-2.5"
                      >
                        <View className="flex-row items-center gap-1.5">
                          <Avatar user={people.get(transfer.fromUserId)} size="xs" />
                          <Text numberOfLines={1} className="shrink text-sm font-bold text-ink">
                            {name(transfer.fromUserId)}
                          </Text>
                          <ArrowRight
                            size={16}
                            color={colors["ink-faint"]}
                            accessibilityLabel={t("plans:split.to")}
                          />
                          <Avatar user={people.get(transfer.toUserId)} size="xs" />
                          <Text numberOfLines={1} className="shrink text-sm font-bold text-ink">
                            {name(transfer.toUserId)}
                          </Text>
                          <Text className="ml-auto font-black text-ink">
                            {money(transfer.amount, currency)}
                          </Text>
                        </View>
                        {transfer.toUserId === myId ? (
                          <Button
                            testID={`transfer-received-${transfer.fromUserId}`}
                            variant="lime"
                            size="sm"
                            block
                            icon={<HandCoins size={16} color={INK_ON_BRIGHT} />}
                            loading={settle.isPending}
                            onPress={() => confirmReceived(transfer, currency)}
                          >
                            {t("plans:split.received")}
                          </Button>
                        ) : (
                          transfer.fromUserId === myId && (
                            <Text className="text-xs font-bold text-ink-soft">
                              {t("plans:split.payHint", { name: name(transfer.toUserId) })}
                            </Text>
                          )
                        )}
                      </View>
                    ))
                  : currencySplit.total > 0n && (
                      <Text className="text-center text-sm font-black text-success">
                        🎉 {t("plans:split.allSettled")}
                      </Text>
                    )}

                <Toggle
                  testID="split-balances-toggle"
                  label={t("plans:split.balances")}
                  open={showBalances}
                  onPress={() => setShowBalances(!showBalances)}
                />
                {showBalances &&
                  currencySplit.balances.map((balance) => (
                    <View key={balance.userId} className="flex-row items-center gap-2">
                      <Avatar user={people.get(balance.userId)} size="xs" />
                      <View className="flex-1">
                        <Text numberOfLines={1} className="text-sm font-bold text-ink">
                          {name(balance.userId)}
                        </Text>
                        <Text className="text-xs text-ink-soft">
                          {t("plans:split.paidOwed", {
                            paid: money(balance.paid, currency),
                            owed: money(balance.owed, currency),
                          })}
                        </Text>
                      </View>
                      <Text
                        className={`font-black ${
                          balance.net > 0n
                            ? "text-success"
                            : balance.net < 0n
                              ? "text-danger"
                              : "text-ink-faint"
                        }`}
                      >
                        {balance.net > 0n ? "+" : ""}
                        {money(balance.net, currency)}
                      </Text>
                    </View>
                  ))}
              </View>
            );
          })}

          {list.length > 0 && (
            <View className="overflow-hidden rounded-card bg-surface">
              {list.map((expense) => {
                const editable = canEditExpense(plan, expense, myId);
                return (
                  <Pressable
                    key={expense.id}
                    testID={`expense-${expense.id}`}
                    accessibilityRole={editable ? "button" : undefined}
                    disabled={!editable}
                    onPress={() => setEditing(expense)}
                    className="min-h-14 flex-row items-center gap-3 border-b border-line px-4 py-3 active:bg-surface-2"
                  >
                    <View className="size-10 items-center justify-center rounded-xl bg-surface-2">
                      <Text className="text-xl">🧾</Text>
                    </View>
                    <View className="flex-1">
                      <Text numberOfLines={1} className="font-bold text-ink">
                        {expense.title}
                      </Text>
                      <Text numberOfLines={1} className="text-sm text-ink-soft">
                        {t("plans:split.paidBy", {
                          name: name(expense.paidByUserId),
                          count: expense.shares.length,
                        })}
                      </Text>
                    </View>
                    <Text className="font-black text-ink">
                      {money(expense.amount, expense.currency)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          {(settlements.length > 0 || removed.length > 0) && (
            <View className="gap-2 rounded-card bg-surface p-4">
              <Toggle
                testID="split-history-toggle"
                label={t("plans:split.history", { count: settlements.length })}
                open={showHistory}
                onPress={() => setShowHistory(!showHistory)}
              />
              {showHistory && (
                <>
                  {settlements.map((settlement) => (
                    <View
                      key={settlement.id}
                      testID="settlement"
                      className="flex-row items-center gap-2"
                    >
                      <Text className="flex-1 text-sm text-ink">
                        <Text className="font-bold">
                          ✅{" "}
                          {t("plans:split.settlement", {
                            to: name(settlement.toUserId),
                            from: name(settlement.fromUserId),
                            amount: money(settlement.amount, settlement.currency),
                          })}
                        </Text>
                        <Text className="text-xs text-ink-faint">
                          {"  "}
                          {compactAge(i18n, toMillis(settlement.createdAt))}
                        </Text>
                      </Text>
                      {settlement.toUserId === myId && (
                        <Button
                          testID={`settlement-undo-${settlement.id}`}
                          variant="ghost"
                          size="sm"
                          icon={<Undo2 size={14} color={colors.ink} />}
                          onPress={() => confirmUndo(settlement)}
                        >
                          {t("plans:split.undo")}
                        </Button>
                      )}
                    </View>
                  ))}
                  {removed.map((settlement) => (
                    <Text key={settlement.id} className="text-sm text-ink-faint">
                      <Text className="line-through">
                        {t("plans:split.settlement", {
                          to: name(settlement.toUserId),
                          from: name(settlement.fromUserId),
                          amount: money(settlement.amount, settlement.currency),
                        })}
                      </Text>
                      <Text className="text-xs">
                        {"  "}
                        {t("plans:split.undoneBy", { name: name(settlement.removedByUserId) })}
                      </Text>
                    </Text>
                  ))}
                </>
              )}
            </View>
          )}
        </>
      )}

      <ExpenseSheet plan={plan} visible={adding} onClose={() => setAdding(false)} />
      <ExpenseSheet
        plan={plan}
        expense={editing}
        visible={Boolean(editing)}
        onClose={() => setEditing(undefined)}
      />
    </Page>
  );
}

/** A line that opens or closes what is under it. */
function Toggle({
  label,
  open,
  onPress,
  testID,
}: {
  label: string;
  open: boolean;
  onPress(): void;
  testID: string;
}) {
  const { colors } = useTheme();
  const Icon = open ? ChevronUp : ChevronDown;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      onPress={onPress}
      className="flex-row items-center gap-1"
    >
      <Text className="text-sm font-bold text-ink-soft">{label}</Text>
      <Icon size={16} color={colors["ink-soft"]} />
    </Pressable>
  );
}
