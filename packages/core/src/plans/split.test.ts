import { create, plans } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import {
  canEditExpense,
  type ExpenseDraft,
  expenseDraft,
  expensePeople,
  expenseProblem,
  hasRemainder,
  myNet,
  readExpense,
  sharePreview,
  toExpenseInput,
} from "./split";

const ME = { id: "me", handle: "me", displayName: "わたし" };
const YUI = { id: "yui", handle: "yui", displayName: "ゆい" };
const AOI = { id: "aoi", handle: "aoi", displayName: "あおい" };

const PLAN = create(plans.PlanSchema, {
  id: "p1",
  status: plans.PlanStatus.ACTIVE,
  currency: "JPY",
  myRole: plans.PlanRole.GUEST,
  myRsvp: plans.Rsvp.GOING,
  participants: [
    { user: YUI, role: plans.PlanRole.HOST, rsvp: plans.Rsvp.GOING },
    { user: ME, role: plans.PlanRole.GUEST, rsvp: plans.Rsvp.GOING },
    { user: AOI, role: plans.PlanRole.GUEST, rsvp: plans.Rsvp.MAYBE },
  ],
});

const draft = (patch: Partial<ExpenseDraft>): ExpenseDraft => ({
  ...expenseDraft(PLAN, undefined, "me"),
  title: "カラオケ代",
  amount: "3000",
  ...patch,
});

describe("the expense form", () => {
  it("offers only people who are going, plus whoever is already in the expense", () => {
    expect(expensePeople(PLAN).map((user) => user.id)).toEqual(["yui", "me"]);
    const expense = create(plans.ExpenseSchema, {
      paidByUserId: "yui",
      shares: [{ userId: "aoi" }],
    });
    expect(expensePeople(PLAN, expense).map((user) => user.id)).toEqual(["yui", "me", "aoi"]);
  });

  it("starts a new expense as paid by the caller, for everyone going", () => {
    expect(expenseDraft(PLAN, undefined, "me")).toMatchObject({
      payerId: "me",
      method: "equal",
      included: ["yui", "me"],
    });
    // Someone not going pays nothing by default: the first person going does.
    expect(expenseDraft(PLAN, undefined, "aoi").payerId).toBe("yui");
  });

  it("starts an existing expense from its fields", () => {
    const expense = create(plans.ExpenseSchema, {
      title: "ごはん",
      amount: 1250n,
      currency: "USD",
      paidByUserId: "yui",
      method: plans.SplitMethod.EXACT,
      shares: [
        { userId: "yui", amount: 1000n },
        { userId: "me", amount: 250n },
      ],
    });
    expect(expenseDraft(PLAN, expense, "me")).toMatchObject({
      title: "ごはん",
      amount: "12.50",
      method: "exact",
      included: ["yui", "me"],
      exact: { yui: "10.00", me: "2.50" },
    });
  });

  it("names the first thing to fix", () => {
    const people = expensePeople(PLAN);
    const problem = (value: ExpenseDraft) =>
      expenseProblem(value, readExpense(value, people, "JPY"));
    expect(problem(draft({ title: " " }))).toEqual({ key: "title" });
    expect(problem(draft({ amount: "0" }))).toEqual({ key: "amount" });
    expect(problem(draft({ included: [] }))).toEqual({ key: "people" });
    expect(problem(draft({ method: "exact", exact: { yui: "1000", me: "1500" } }))).toEqual({
      key: "exact",
      rest: 500n,
    });
    expect(problem(draft({ method: "shares", weights: { yui: "0" } }))).toEqual({ key: "weights" });
    expect(problem(draft({}))).toBeNull();
  });

  it("sends the shares the way the method needs them", () => {
    const people = expensePeople(PLAN);
    const shares = draft({ method: "shares", weights: { yui: "2" } });
    expect(toExpenseInput(shares, readExpense(shares, people, "JPY"), "JPY")).toMatchObject({
      title: "カラオケ代",
      amount: 3000n,
      currency: "JPY",
      paidByUserId: "me",
      method: plans.SplitMethod.SHARES,
      shares: [
        { userId: "yui", amount: 0n, weight: 2 },
        { userId: "me", amount: 0n, weight: 1 },
      ],
    });
    const exact = draft({ method: "exact", exact: { yui: "1000", me: "2000" } });
    expect(toExpenseInput(exact, readExpense(exact, people, "JPY"), "JPY").shares).toMatchObject([
      { userId: "yui", amount: 1000n, weight: 0 },
      { userId: "me", amount: 2000n, weight: 0 },
    ]);
  });

  it("previews each part while it can be told", () => {
    const people = expensePeople(PLAN);
    const equal = draft({ amount: "3001" });
    const readEqual = readExpense(equal, people, "JPY");
    expect(sharePreview(equal, readEqual, 0, "JPY", "ja")).toBe("1,500円");
    expect(hasRemainder(equal, readEqual)).toBe(true);
    const shares = draft({ method: "shares", weights: { yui: "2" } });
    const readShares = readExpense(shares, people, "JPY");
    expect(sharePreview(shares, readShares, 0, "JPY", "ja")).toBe("2,000円");
    expect(sharePreview(shares, readShares, 1, "JPY", "ja")).toBe("1,000円");
    const exact = draft({ method: "exact" });
    expect(sharePreview(exact, readExpense(exact, people, "JPY"), 0, "JPY", "ja")).toBe("");
  });
});

describe("the cost split", () => {
  it("lets the writer, the payer and the hosts change an expense while the plan is on", () => {
    const expense = create(plans.ExpenseSchema, { createdByUserId: "yui", paidByUserId: "aoi" });
    expect(canEditExpense(PLAN, expense, "me")).toBe(false);
    expect(canEditExpense(PLAN, expense, "aoi")).toBe(true);
    expect(canEditExpense({ ...PLAN, myRole: plans.PlanRole.CO_HOST }, expense, "me")).toBe(true);
    expect(canEditExpense({ ...PLAN, status: plans.PlanStatus.CANCELLED }, expense, "aoi")).toBe(
      false,
    );
  });

  it("reads where the caller stands", () => {
    const split = create(plans.CurrencySplitSchema, {
      currency: "JPY",
      balances: [
        { userId: "me", net: -1500n },
        { userId: "yui", net: 1500n },
      ],
    });
    expect(myNet(split, "me")).toBe(-1500n);
    expect(myNet(split, "aoi")).toBe(0n);
  });
});
