import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { common, plans } from "@tokuly/api";
import {
  type ExpenseDraft,
  expenseCurrency,
  expenseDraft,
  expensePeople,
  expenseProblem,
  formatMoney,
  hasRemainder,
  nameOf,
  planKeys,
  readExpense,
  type SplitMethodKey,
  sharePreview,
  toExpenseInput,
} from "@tokuly/core/plans";
import { Check, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { ErrorNote } from "#/components/page";
import { Sheet } from "#/components/sheet";
import { Tabs } from "#/components/tabs";
import { TextField } from "#/components/text-field";
import { useMe } from "#/features/session/store";
import { INK_ON_BRIGHT, useTheme } from "#/lib/theme";
import { asViewer, showPlanError } from "./actions";

/**
 * Records who paid what and how it is divided, as the web's expense dialog:
 * equally, by exact amounts, or by weights (2 : 1 : 1). Only people who are
 * going can pay or hold a share. `expense` is the one being changed; unset
 * for a new one.
 */
export function ExpenseSheet({
  plan,
  expense,
  visible,
  onClose,
}: {
  plan: plans.Plan;
  expense?: plans.Expense;
  visible: boolean;
  onClose(): void;
}) {
  return (
    <Sheet visible={visible} onClose={onClose} testID="expense-sheet">
      {/* A fresh form each time it opens, from the expense as it is now. */}
      {visible && <ExpenseForm plan={plan} expense={expense} onDone={onClose} />}
    </Sheet>
  );
}

function ExpenseForm({
  plan,
  expense,
  onDone,
}: {
  plan: plans.Plan;
  expense?: plans.Expense;
  onDone(): void;
}) {
  const { t, i18n } = useTranslation("plans");
  const { colors } = useTheme();
  const me = useMe();
  const myId = me?.user?.id ?? "";
  const queryClient = useQueryClient();
  const currency = expenseCurrency(plan, expense);
  const people = expensePeople(plan, expense);
  const [draft, setDraft] = useState<ExpenseDraft>(() => expenseDraft(plan, expense, myId));
  const set = (patch: Partial<ExpenseDraft>) => setDraft((current) => ({ ...current, ...patch }));

  const read = readExpense(draft, people, currency);
  const wrong = expenseProblem(draft, read);
  const problem = !wrong
    ? null
    : wrong.key === "exact"
      ? t("split.form.errors.exact", { rest: formatMoney(wrong.rest, currency, i18n.language) })
      : t(`split.form.errors.${wrong.key}`);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: planKeys.expenses(plan.id) });
    void queryClient.invalidateQueries({ queryKey: planKeys.split(plan.id) });
    void queryClient.invalidateQueries({ queryKey: planKeys.plan(plan.id) });
  };
  const save = useMutation({
    mutationFn: () => {
      const input = toExpenseInput(draft, read, currency);
      return asViewer<{ expense?: plans.Expense }>((service) =>
        expense
          ? service.updateExpense({ expenseId: expense.id, expense: input })
          : service.addExpense({ planId: plan.id, expense: input }),
      );
    },
    onSuccess: (response) => {
      if (!response) return;
      refresh();
      onDone();
    },
    onError: showPlanError,
  });
  const remove = useMutation({
    mutationFn: () =>
      asViewer((service) => service.removeExpense({ expenseId: expense?.id ?? "" })),
    onSuccess: (response) => {
      if (!response) return;
      refresh();
      onDone();
    },
    onError: showPlanError,
  });

  const toggle = (user: common.UserSummary) =>
    set({
      included: draft.included.includes(user.id)
        ? draft.included.filter((id) => id !== user.id)
        : [...draft.included, user.id],
    });

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-4 px-2 pb-4">
      <Text className="text-center text-lg font-black text-ink">
        {expense ? t("split.form.editTitle") : t("split.form.title")}
      </Text>
      <TextField
        testID="expense-title"
        labelTestID="expense-title-label"
        label={t("split.form.what")}
        placeholder={t("split.form.whatPlaceholder")}
        value={draft.title}
        maxLength={80}
        onChangeText={(title) => set({ title })}
      />
      <TextField
        testID="expense-amount"
        label={t("split.form.amount", { currency })}
        keyboardType="decimal-pad"
        placeholder="0"
        value={draft.amount}
        onChangeText={(amount) => set({ amount })}
      />

      <View className="gap-2">
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("split.form.payer")}</Text>
        <View className="flex-row flex-wrap gap-2">
          {people.map((user) => {
            const selected = draft.payerId === user.id;
            return (
              <Pressable
                key={user.id}
                testID={`expense-payer-${user.id}`}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => set({ payerId: user.id })}
                className={`flex-row items-center gap-1.5 rounded-full border-2 py-1 pr-3 pl-1 ${
                  selected ? "border-ink bg-brand-soft" : "border-line bg-surface"
                }`}
              >
                <Avatar user={user} size="xs" />
                <Text className="text-sm font-black text-ink">
                  {user.id === myId ? t("split.form.me", { name: nameOf(user) }) : nameOf(user)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View className="gap-2">
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("split.form.how")}</Text>
        <Tabs<SplitMethodKey>
          testID="expense-method"
          value={draft.method}
          onChange={(method) => set({ method })}
          items={[
            { value: "equal", label: t("split.form.equal") },
            { value: "exact", label: t("split.form.exact") },
            { value: "shares", label: t("split.form.shares") },
          ]}
        />
        <View className="gap-1">
          {people.map((user) => {
            const on = draft.included.includes(user.id);
            const index = read.included.findIndex((other) => other.id === user.id);
            return (
              <View
                key={user.id}
                className={`flex-row items-center gap-2 rounded-2xl px-2 py-1.5 ${on ? "bg-surface-2" : ""}`}
              >
                <Pressable
                  testID={`expense-person-${user.id}`}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={nameOf(user)}
                  onPress={() => toggle(user)}
                  className="flex-1 flex-row items-center gap-2.5"
                >
                  <View
                    className={`size-7 items-center justify-center rounded-lg border-2 ${
                      on ? "border-ink bg-lime" : "border-line"
                    }`}
                  >
                    {on && <Check size={16} strokeWidth={3} color={INK_ON_BRIGHT} />}
                  </View>
                  <Avatar user={user} size="xs" />
                  <Text numberOfLines={1} className="shrink font-bold text-ink">
                    {nameOf(user)}
                  </Text>
                </Pressable>
                {on && draft.method === "exact" && (
                  <TextInput
                    testID={`expense-exact-${user.id}`}
                    accessibilityLabel={t("split.form.exactFor", { name: nameOf(user) })}
                    keyboardType="decimal-pad"
                    placeholder="0"
                    placeholderTextColor={colors["ink-faint"]}
                    value={draft.exact[user.id] ?? ""}
                    onChangeText={(value) => set({ exact: { ...draft.exact, [user.id]: value } })}
                    className="h-10 w-24 rounded-xl border-2 border-line bg-surface px-3 text-right font-bold text-ink"
                  />
                )}
                {on && draft.method === "shares" && (
                  <TextInput
                    testID={`expense-weight-${user.id}`}
                    accessibilityLabel={t("split.form.weightFor", { name: nameOf(user) })}
                    keyboardType="number-pad"
                    value={draft.weights[user.id] ?? "1"}
                    onChangeText={(value) =>
                      set({ weights: { ...draft.weights, [user.id]: value } })
                    }
                    className="h-10 w-14 rounded-xl border-2 border-line bg-surface px-2 text-center font-bold text-ink"
                  />
                )}
                {on && draft.method !== "exact" && (
                  <Text className="w-20 text-right text-sm font-bold text-ink-soft">
                    {sharePreview(draft, read, index, currency, i18n.language)}
                  </Text>
                )}
              </View>
            );
          })}
        </View>
        {hasRemainder(draft, read) && (
          <Text className="px-1 text-xs text-ink-faint">{t("split.form.remainder")}</Text>
        )}
        <Text className="px-1 text-xs text-ink-faint">{t("split.form.goingOnly")}</Text>
      </View>

      {problem && (draft.title || draft.amount) ? <ErrorNote>{problem}</ErrorNote> : null}

      <Button
        testID="expense-save"
        block
        loading={save.isPending}
        disabled={Boolean(problem)}
        onPress={() => save.mutate()}
      >
        {expense ? t("split.form.save") : t("split.form.add")}
      </Button>
      {expense && (
        <Button
          testID="expense-delete"
          variant="ghost"
          block
          loading={remove.isPending}
          icon={<Trash2 size={16} color={colors.danger} />}
          onPress={() => remove.mutate()}
        >
          <Text className="font-black text-danger">{t("split.form.delete")}</Text>
        </Button>
      )}
    </ScrollView>
  );
}
