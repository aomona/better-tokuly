import { type common, create, plans } from "@tokuly/api";
import { formatMoney, moneyInputValue, parseMoney } from "./money";
import { isHostLike } from "./plan";

/** How an expense is divided: equally, by exact amounts, or by weights (2 : 1 : 1). */
export type SplitMethodKey = "equal" | "exact" | "shares";

export const SPLIT_METHODS: Record<SplitMethodKey, plans.SplitMethod> = {
  equal: plans.SplitMethod.EQUAL,
  exact: plans.SplitMethod.EXACT,
  shares: plans.SplitMethod.SHARES,
};

export const splitMethodKey = (method: plans.SplitMethod): SplitMethodKey =>
  method === plans.SplitMethod.EXACT
    ? "exact"
    : method === plans.SplitMethod.SHARES
      ? "shares"
      : "equal";

/** An expense as it is being written: the fields as typed. */
export interface ExpenseDraft {
  title: string;
  amount: string;
  payerId: string;
  method: SplitMethodKey;
  /** Who the expense was for. */
  included: string[];
  /** Per person: the amount typed (exact) or the weight (shares). */
  exact: Record<string, string>;
  weights: Record<string, string>;
}

/** The currency an expense is written in: its own, else the plan's, else yen. */
export const expenseCurrency = (plan: plans.Plan, expense?: plans.Expense): string =>
  expense?.currency || plan.currency || "JPY";

/**
 * Who can pay or hold a share of an expense: whoever is going, plus anyone
 * already part of this expense (they may stay in it).
 */
export function expensePeople(plan: plans.Plan, expense?: plans.Expense): common.UserSummary[] {
  const inExpense = new Set([
    expense?.paidByUserId ?? "",
    ...(expense?.shares.map((share) => share.userId) ?? []),
  ]);
  return plan.participants.flatMap((participant) =>
    participant.user &&
    (participant.rsvp === plans.Rsvp.GOING || inExpense.has(participant.user.id))
      ? [participant.user]
      : [],
  );
}

/** The form of an expense: its fields to change it, or a new one the caller paid for everyone. */
export function expenseDraft(
  plan: plans.Plan,
  expense: plans.Expense | undefined,
  myId: string,
): ExpenseDraft {
  const currency = expenseCurrency(plan, expense);
  if (expense)
    return {
      title: expense.title,
      amount: moneyInputValue(expense.amount, currency),
      payerId: expense.paidByUserId,
      method: splitMethodKey(expense.method),
      included: expense.shares.map((share) => share.userId),
      exact: Object.fromEntries(
        expense.shares.map((share) => [share.userId, moneyInputValue(share.amount, currency)]),
      ),
      weights: Object.fromEntries(
        expense.shares.map((share) => [share.userId, String(share.weight || 1)]),
      ),
    };
  const people = expensePeople(plan);
  return {
    title: "",
    amount: "",
    payerId: people.some((user) => user.id === myId) ? myId : (people[0]?.id ?? ""),
    method: "equal",
    included: people.map((user) => user.id),
    exact: {},
    weights: {},
  };
}

/** What is wrong with a draft, under `split.form.errors.<key>`; `rest` is what the exact amounts miss. */
export type ExpenseProblem =
  | { key: "title" | "amount" | "people" | "weights" }
  | { key: "exact"; rest: bigint };

/** A draft read as numbers: the amount, the people it is for, and each one's part. */
export interface ReadExpense {
  amount: bigint | null;
  included: common.UserSummary[];
  /** Per included person, what they typed (exact); `null` where it is not an amount. */
  exactAmounts: (bigint | null)[];
  /** Per included person, their weight (shares). */
  weights: number[];
}

export function readExpense(
  draft: ExpenseDraft,
  people: common.UserSummary[],
  currency: string,
): ReadExpense {
  const included = people.filter((user) => draft.included.includes(user.id));
  return {
    amount: parseMoney(draft.amount, currency),
    included,
    exactAmounts: included.map((user) => {
      const typed = draft.exact[user.id]?.trim();
      return typed ? parseMoney(typed, currency) : 0n;
    }),
    weights: included.map((user) => Number(draft.weights[user.id] ?? "1")),
  };
}

/** The first thing to fix before an expense can be saved, or `null`. */
export function expenseProblem(draft: ExpenseDraft, read: ReadExpense): ExpenseProblem | null {
  if (!draft.title.trim()) return { key: "title" };
  if (read.amount === null) return { key: "amount" };
  if (read.included.length === 0) return { key: "people" };
  if (draft.method === "exact") {
    const total = read.exactAmounts.reduce<bigint>((sum, value) => sum + (value ?? 0n), 0n);
    if (read.exactAmounts.some((value) => value === null) || total !== read.amount)
      return { key: "exact", rest: read.amount - total };
  }
  if (
    draft.method === "shares" &&
    read.weights.some((weight) => !Number.isInteger(weight) || weight < 1 || weight > 1000)
  )
    return { key: "weights" };
  return null;
}

/** The expense as the API takes it; only call it for a draft without a problem. */
export function toExpenseInput(
  draft: ExpenseDraft,
  read: ReadExpense,
  currency: string,
): plans.ExpenseInput {
  return create(plans.ExpenseInputSchema, {
    title: draft.title.trim(),
    amount: read.amount ?? 0n,
    currency,
    paidByUserId: draft.payerId,
    method: SPLIT_METHODS[draft.method],
    shares: read.included.map((user, index) => ({
      userId: user.id,
      amount: draft.method === "exact" ? (read.exactAmounts[index] ?? 0n) : 0n,
      weight: draft.method === "shares" ? (read.weights[index] ?? 1) : 0,
    })),
  });
}

/**
 * What the `index`th included person pays, written out, while it can be
 * told before saving (equal or by weights); empty otherwise.
 */
export function sharePreview(
  draft: ExpenseDraft,
  read: ReadExpense,
  index: number,
  currency: string,
  language: string,
): string {
  const { amount, included, weights } = read;
  if (amount === null || included.length === 0 || index < 0) return "";
  if (draft.method === "equal")
    return formatMoney(amount / BigInt(included.length), currency, language);
  const weight = weights[index] ?? 0;
  const total = weights.reduce((sum, each) => sum + (Number.isFinite(each) ? each : 0), 0);
  if (draft.method === "shares" && total > 0 && Number.isInteger(weight) && weight > 0)
    return formatMoney((amount * BigInt(weight)) / BigInt(total), currency, language);
  return "";
}

/** Whether an equal split leaves yen over (they are spread one at a time). */
export function hasRemainder(draft: ExpenseDraft, read: ReadExpense): boolean {
  return (
    draft.method === "equal" &&
    read.amount !== null &&
    read.included.length > 0 &&
    read.amount % BigInt(read.included.length) !== 0n
  );
}

/** Who may change an expense: its writer, its payer, and the hosts, while the plan is on. */
export function canEditExpense(plan: plans.Plan, expense: plans.Expense, myId: string): boolean {
  return (
    plan.status === plans.PlanStatus.ACTIVE &&
    (expense.createdByUserId === myId || expense.paidByUserId === myId || isHostLike(plan))
  );
}

/** Where the caller stands in one currency: above zero they get money back, below they owe. */
export function myNet(split: plans.CurrencySplit, myId: string): bigint {
  return split.balances.find((balance) => balance.userId === myId)?.net ?? 0n;
}
