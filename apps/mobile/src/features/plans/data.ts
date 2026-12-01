import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { plans } from "@tokuly/api";
import { DEFAULT_TIME_ZONE } from "@tokuly/core/format";
import {
  answerFreeStatus,
  type FreeBoardPage,
  patchFreeStatuses,
  planKeys,
  planQueries,
} from "@tokuly/core/plans";
import { Alert } from "react-native";
import { useMe } from "#/features/session/store";
import { api } from "#/lib/api";
import { errorMessage } from "#/lib/errors";

/**
 * Plans in the query cache. The keys, query options, rules and cache edits
 * are `@tokuly/core/plans`; this file wires them to the phone's API client
 * (`api()` when called: whoever is signed in now) and the account's clock.
 */
export const planClient = () => api().service(plans.PlanService);
export const freeClient = () => api().service(plans.FreeService);
export const pollClient = () => api().service(plans.PollService);
export const anniversaryClient = () => api().service(plans.AnniversaryService);
export const calendarClient = () => api().service(plans.CalendarService);

/**
 * The time zone plans are read and written in: the account's, wherever the
 * phone is (someone travelling keeps their days), as on the web.
 */
export function usePlanZone(): string {
  return useMe()?.timeZone || DEFAULT_TIME_ZONE;
}

/** One plan with its participants; `null` when the viewer is not in it (any more). */
export function usePlan(planId: string) {
  return useQuery({ ...planQueries.plan(planClient, planId), enabled: planId !== "" });
}

/** Every expense of a plan, newest first; `expensesChanged` pushes read it again. */
export function useExpenses(planId: string) {
  return useQuery({ ...planQueries.expenses(planClient, planId), enabled: planId !== "" });
}

/** Where everyone of a plan stands per currency, the transfers that settle it, and those recorded. */
export function useSplit(planId: string) {
  return useQuery({ ...planQueries.split(planClient, planId), enabled: planId !== "" });
}

/** The viewer's plans of one kind, as far as they are loaded. */
export function usePlanList(filter: plans.PlanListFilter) {
  const query = useInfiniteQuery(planQueries.list(planClient, filter));
  return { plans: query.data?.pages.flatMap((page) => page.plans), paging: query };
}

/** One date poll by its ID or the short ID of its link; `null` when the viewer may not see it. */
export function usePoll(pollId: string) {
  return useQuery({ ...planQueries.poll(pollClient, pollId), enabled: pollId !== "" });
}

/** The viewer's date polls, open ones first, as far as they are loaded. */
export function usePolls() {
  const query = useInfiniteQuery(planQueries.polls(pollClient));
  return { polls: query.data?.pages.flatMap((page) => page.polls), paging: query };
}

/** Everything dated in `month` (`YYYY-MM`) on the account's clock. */
export function useCalendar(month: string) {
  return useQuery(planQueries.calendar(calendarClient, month, usePlanZone()));
}

/** The viewer's countdowns and the ones friends shared with them, nearest day first. */
export function useCountdowns() {
  return useQuery({
    queryKey: planKeys.countdowns,
    queryFn: async () =>
      (await anniversaryClient().listCountdowns({ page: { limit: 100, cursor: "" } })).countdowns,
  });
}

/** One countdown; `null` when the viewer may not see it (any more). */
export function useCountdown(countdownId: string) {
  return useQuery({
    queryKey: planKeys.countdown(countdownId),
    queryFn: async () =>
      (await anniversaryClient().getCountdown({ countdownId })).countdown ?? null,
    enabled: countdownId !== "",
  });
}

/** The viewer's "days since" counters, and couple invitations sent and received. */
export function useAnniversaries() {
  return useQuery({
    queryKey: planKeys.anniversaries,
    queryFn: async () => (await anniversaryClient().listAnniversaries({})).anniversaries,
  });
}

/** Birthdays of the friends who share theirs, next one first. */
export function useBirthdays() {
  return useQuery({
    queryKey: planKeys.birthdays,
    queryFn: async () => (await anniversaryClient().listBirthdays({})).birthdays,
  });
}

/** The viewer's plans settings: whether friends see their birthday. */
export function usePlansSettings() {
  return useQuery({
    queryKey: planKeys.settings,
    queryFn: async () => (await anniversaryClient().getPlansSettings({})).settings ?? null,
  });
}

/** Who is free (ひま) among the friends, and the viewer's own status, kept current by plans events. */
export function useFreeBoard() {
  const query = useInfiniteQuery({
    queryKey: planKeys.freeFriends,
    queryFn: async ({ pageParam }): Promise<FreeBoardPage> => {
      const response = await freeClient().listFreeFriends({
        page: { limit: 50, cursor: pageParam },
      });
      return {
        statuses: response.statuses,
        mine: response.mine,
        nextCursor: response.page?.nextCursor ?? "",
      };
    },
    initialPageParam: "",
    getNextPageParam: (last) => last.nextCursor || undefined,
  });
  const pages = query.data?.pages;
  return {
    statuses: pages?.flatMap((page) => page.statuses) ?? [],
    mine: pages?.[0]?.mine,
    isPending: query.isPending,
  };
}

/** Says ひま (or changes it): the board shows it at once. */
export function useSetFree() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (request: {
      window: plans.FreeWindow;
      note: string;
      audience: plans.FreeAudience;
      chosenUserIds: string[];
    }) =>
      (
        await answerFreeStatus(
          queryClient,
          freeClient().setFreeStatus({ ...request, note: request.note.trim() }),
          (answer) => answer.status,
        )
      ).status,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: planKeys.free }),
    onError: (error) => Alert.alert(errorMessage(error, { namespace: "plans" })),
  });
}

/** Ends the viewer's ひま before its time. */
export function useEndFree() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      answerFreeStatus(queryClient, freeClient().clearFreeStatus({}), () => undefined),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: planKeys.free }),
    onError: (error) => Alert.alert(errorMessage(error, { namespace: "plans" })),
  });
}

/**
 * "あそぼ!" to a friend's status. The face shows it as sent at once; the
 * answer comes back with the friend's status as the server has it.
 */
export function useAnswerFree() {
  const queryClient = useQueryClient();
  const mark = (userId: string, answered: boolean) =>
    patchFreeStatuses(queryClient, (statuses) =>
      statuses.map((status) =>
        status.user?.id === userId ? { ...status, answeredByMe: answered } : status,
      ),
    );
  return useMutation({
    mutationFn: (status: plans.FreeStatus) =>
      freeClient().answerFreeStatus({ userId: status.user?.id ?? "", message: "" }),
    onMutate: (status) => {
      if (status.user) mark(status.user.id, true);
      return { before: status.answeredByMe };
    },
    onError: (error, status, context) => {
      if (status.user) mark(status.user.id, context?.before ?? false);
      Alert.alert(errorMessage(error, { namespace: "plans" }));
      // A status that is gone should leave the strip.
      void queryClient.invalidateQueries({ queryKey: planKeys.freeFriends });
    },
  });
}
