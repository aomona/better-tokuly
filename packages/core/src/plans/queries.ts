import type { plans } from "@tokuly/api";
import { type ClientSource, journal } from "../query";
import { planKeys as keys } from "./keys";

type Plans = ClientSource<typeof plans.PlanService>;
type Polls = ClientSource<typeof plans.PollService>;
type Calendars = ClientSource<typeof plans.CalendarService>;

/** How many plans a list asks for at a time. */
const PAGE_SIZE = 30;

/** One page of a list of plans, as it is cached. */
export interface PlanPage {
  plans: plans.Plan[];
  nextCursor: string;
}

/** One page of the caller's date polls, as it is cached. */
export interface PollPage {
  polls: plans.Poll[];
  nextCursor: string;
}

/** Query options of plans. Each app adds its hooks around them. */
export const planQueries = {
  /**
   * One plan with its participants and checklist; `null` when the caller is
   * not in it. Pushes reach it through `pushTo` (see `applyPlansEvent`).
   */
  plan: (client: Plans, planId: string) => ({
    queryKey: keys.plan(planId),
    queryFn: async ({ signal }: { signal: AbortSignal }) =>
      (await client().getPlan({ planId }, { signal })).plan ?? null,
    persister: journal,
  }),

  /** The caller's plans of one kind (declined ones left out), in pages. */
  list: (client: Plans, filter: plans.PlanListFilter) => ({
    queryKey: keys.planList(filter),
    queryFn: async ({ pageParam }: { pageParam: string }): Promise<PlanPage> => {
      const response = await client().listPlans({
        filter,
        includeDeclined: false,
        page: { limit: PAGE_SIZE, cursor: pageParam },
      });
      return { plans: response.plans, nextCursor: response.page?.nextCursor ?? "" };
    },
    initialPageParam: "",
    getNextPageParam: (page: PlanPage) => page.nextCursor || undefined,
  }),
  /**
   * One date poll by its ID or the short ID of its link; `null` when the
   * caller may not see it. Pushes reach it through `pushTo`.
   */
  poll: (client: Polls, pollId: string) => ({
    queryKey: keys.poll(pollId),
    queryFn: async ({ signal }: { signal: AbortSignal }) =>
      (await client().getPoll({ pollId }, { signal })).poll ?? null,
    persister: journal,
  }),

  /** The polls the caller created or takes part in, open ones first, in pages. */
  polls: (client: Polls) => ({
    queryKey: keys.polls,
    queryFn: async ({ pageParam }: { pageParam: string }): Promise<PollPage> => {
      const response = await client().listPolls({ page: { limit: PAGE_SIZE, cursor: pageParam } });
      return { polls: response.polls, nextCursor: response.page?.nextCursor ?? "" };
    },
    initialPageParam: "",
    getNextPageParam: (page: PollPage) => page.nextCursor || undefined,
  }),
  /**
   * Every expense of a plan (they come in pages; a plan holds at most 500).
   * `expensesChanged` pushes read it again.
   */
  expenses: (client: Plans, planId: string) => ({
    queryKey: keys.expenses(planId),
    queryFn: async (): Promise<plans.Expense[]> => {
      const expenses: plans.Expense[] = [];
      let cursor = "";
      do {
        const page = await client().listExpenses({ planId, page: { limit: 100, cursor } });
        expenses.push(...page.expenses);
        cursor = page.page?.nextCursor ?? "";
      } while (cursor);
      return expenses;
    },
  }),

  /** Where everyone stands per currency, the transfers that settle it, and the transfers recorded. */
  split: (client: Plans, planId: string) => ({
    queryKey: keys.split(planId),
    queryFn: () => client().getSplit({ planId }),
  }),

  /** Everything dated in `month` (`YYYY-MM`), its days on `zone`'s clock. */
  calendar: (client: Calendars, month: string, zone: string) => ({
    queryKey: keys.calendar(month),
    queryFn: async () => (await client().getCalendar({ month, timeZone: zone })).entries,
  }),
};
