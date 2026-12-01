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
  readExpense,
  type SplitMethodKey,
  sharePreview,
  toExpenseInput,
} from "@tokuly/core/plans";
import { Check, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Avatar } from "#/components/ui/avatar";
import { Button } from "#/components/ui/button";
import { Dialog } from "#/components/ui/dialog";
import { TextField } from "#/components/ui/field";
import { SelectField } from "#/components/ui/select";
import { Tabs } from "#/components/ui/tabs";
import { EmojiText } from "#/features/emoji";
import { cn } from "#/lib/cn";
import { errorMessage } from "#/lib/errors";
import { useTranslation } from "#/lib/use-translation";
import { useMe } from "#/stores/session";
import { keys, nameOf, planClient } from "../api";

type Method = SplitMethodKey;
type Draft = ExpenseDraft;

/**
 * Records who paid what and how it is divided: equally, by exact amounts, or
 * by weights (2 : 1 : 1). Only people who are going can pay or hold a share.
 */
export function ExpenseDialog({
  plan,
  expense,
  open,
  onOpenChange,
}: {
  plan: plans.Plan;
  /** The expense being changed; unset for a new one. */
  expense?: plans.Expense;
  open: boolean;
  onOpenChange(open: boolean): void;
}) {
  const { t, i18n } = useTranslation("plans");
  const me = useMe();
  const queryClient = useQueryClient();
  const currency = expenseCurrency(plan, expense);
  const myId = me?.user?.id ?? "";
  const people = expensePeople(plan, expense);

  const initial = (): Draft => expenseDraft(plan, expense, myId);
  const [draft, setDraft] = useState<Draft>(initial);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setDraft(initial());
  }
  const set = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));

  const read = readExpense(draft, people, currency);
  const { included } = read;
  const wrong = expenseProblem(draft, read);
  const problem: string | null = !wrong
    ? null
    : wrong.key === "exact"
      ? t("split.form.errors.exact", {
          rest: formatMoney(wrong.rest, currency, i18n.language),
        })
      : t(`split.form.errors.${wrong.key}`);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: keys.expenses(plan.id) });
    void queryClient.invalidateQueries({ queryKey: keys.split(plan.id) });
    void queryClient.invalidateQueries({ queryKey: keys.plan(plan.id) });
  };
  const onError = (error: unknown) => toast.error(errorMessage(error, { namespace: "plans" }));
  const save = useMutation({
    mutationFn: async () => {
      const input = toExpenseInput(draft, read, currency);
      if (expense) await planClient().updateExpense({ expenseId: expense.id, expense: input });
      else await planClient().addExpense({ planId: plan.id, expense: input });
    },
    onSuccess: () => {
      refresh();
      onOpenChange(false);
      toast.success(expense ? t("split.saved") : t("split.added"));
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: () => planClient().removeExpense({ expenseId: expense?.id ?? "" }),
    onSuccess: () => {
      refresh();
      onOpenChange(false);
      toast(t("split.removed"));
    },
    onError,
  });

  const toggle = (user: common.UserSummary) =>
    set({
      included: draft.included.includes(user.id)
        ? draft.included.filter((id) => id !== user.id)
        : [...draft.included, user.id],
    });
  const preview = (index: number): string =>
    sharePreview(draft, read, index, currency, i18n.language);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={expense ? t("split.form.editTitle") : t("split.form.title")}
      footer={
        <>
          {expense && (
            <Button
              variant="ghost"
              className="mr-auto text-danger"
              icon={<Trash2 className="size-4" />}
              loading={remove.isPending}
              onClick={() => remove.mutate()}
            >
              {t("split.form.delete")}
            </Button>
          )}
          <Button
            loading={save.isPending}
            disabled={Boolean(problem)}
            onClick={() => save.mutate()}
          >
            {expense ? t("split.form.save") : t("split.form.add")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <TextField
          label={t("split.form.what")}
          placeholder={t("split.form.whatPlaceholder")}
          value={draft.title}
          maxLength={80}
          onChange={(event) => set({ title: event.target.value })}
        />
        <TextField
          label={t("split.form.amount", { currency })}
          inputMode="decimal"
          placeholder="0"
          value={draft.amount}
          onChange={(event) => set({ amount: event.target.value })}
        />
        <SelectField
          label={t("split.form.payer")}
          value={draft.payerId}
          onChange={(payerId) => set({ payerId })}
          options={people.map((user) => ({
            value: user.id,
            label: user.id === myId ? t("split.form.me", { name: nameOf(user) }) : nameOf(user),
          }))}
        />

        <div className="flex flex-col gap-2">
          <p className="px-1 text-sm font-bold text-ink-soft">{t("split.form.how")}</p>
          <Tabs<Method>
            value={draft.method}
            onChange={(method) => set({ method })}
            items={[
              { value: "equal", label: t("split.form.equal") },
              { value: "exact", label: t("split.form.exact") },
              { value: "shares", label: t("split.form.shares") },
            ]}
          />
          <ul className="flex flex-col gap-1">
            {people.map((user) => {
              const on = draft.included.includes(user.id);
              const index = included.findIndex((other) => other.id === user.id);
              return (
                <li
                  key={user.id}
                  className={cn(
                    "flex items-center gap-2 rounded-2xl px-2 py-1.5",
                    on && "bg-surface-2",
                  )}
                >
                  {/* biome-ignore lint/a11y/useSemanticElements: the whole row is the tick box. */}
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    aria-label={nameOf(user)}
                    onClick={() => toggle(user)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span
                      className={cn(
                        "grid size-7 shrink-0 place-items-center rounded-lg border-2",
                        on ? "border-ink bg-lime text-[#17122b]" : "border-line",
                      )}
                    >
                      {on && <Check className="size-4" strokeWidth={3} />}
                    </span>
                    <Avatar user={user} size="xs" />
                    <span className="truncate font-bold">
                      <EmojiText text={nameOf(user)} />
                    </span>
                  </button>
                  {on && draft.method === "exact" && (
                    <input
                      aria-label={t("split.form.exactFor", { name: nameOf(user) })}
                      inputMode="decimal"
                      placeholder="0"
                      value={draft.exact[user.id] ?? ""}
                      onChange={(event) =>
                        set({ exact: { ...draft.exact, [user.id]: event.target.value } })
                      }
                      className="h-10 w-24 rounded-xl border-2 border-line bg-surface px-3 text-right font-bold focus:border-brand focus:outline-none"
                    />
                  )}
                  {on && draft.method === "shares" && (
                    <input
                      aria-label={t("split.form.weightFor", { name: nameOf(user) })}
                      inputMode="numeric"
                      value={draft.weights[user.id] ?? "1"}
                      onChange={(event) =>
                        set({ weights: { ...draft.weights, [user.id]: event.target.value } })
                      }
                      className="h-10 w-14 rounded-xl border-2 border-line bg-surface px-2 text-center font-bold focus:border-brand focus:outline-none"
                    />
                  )}
                  {on && draft.method !== "exact" && (
                    <span className="w-20 shrink-0 text-right text-sm font-bold text-ink-soft">
                      {preview(index)}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          {hasRemainder(draft, read) && (
            <p className="px-1 text-xs text-ink-faint">{t("split.form.remainder")}</p>
          )}
          <p className="px-1 text-xs text-ink-faint">{t("split.form.goingOnly")}</p>
        </div>
        {problem && (draft.title || draft.amount) && (
          <p role="alert" className="px-1 text-sm font-bold text-danger">
            {problem}
          </p>
        )}
      </div>
    </Dialog>
  );
}
