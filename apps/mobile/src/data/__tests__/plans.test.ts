import { beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import { OpenDirectResponseSchema } from "../../../../../packages/api/src/gen/tokuly/chat/v1/chat_pb.ts";
import {
  AddChecklistItemRequestSchema,
  AddChecklistItemResponseSchema,
  AnniversaryKind,
  AnniversaryStatus,
  AnswerFreeStatusRequestSchema,
  AnswerFreeStatusResponseSchema,
  AnswerPollRequestSchema,
  AnswerPollResponseSchema,
  CalendarEntryKind,
  CancelPlanRequestSchema,
  CancelPlanResponseSchema,
  ChecklistKind,
  ClearFreeStatusResponseSchema,
  ClosePollResponseSchema,
  CountdownSharing,
  CreateCountdownRequestSchema,
  CreateCountdownResponseSchema,
  CreatePlanRequestSchema,
  CreatePlanResponseSchema,
  CreatePollRequestSchema,
  CreatePollResponseSchema,
  DeleteCountdownRequestSchema,
  DeleteCountdownResponseSchema,
  DeletePollRequestSchema,
  DeletePollResponseSchema,
  EndAnniversaryRequestSchema,
  EndAnniversaryResponseSchema,
  FinalizePollRequestSchema,
  FinalizePollResponseSchema,
  FreeAudience,
  FreeWindow,
  GetCalendarRequestSchema,
  GetCalendarResponseSchema,
  GetCountdownRequestSchema,
  GetCountdownResponseSchema,
  GetPlanRequestSchema,
  GetPlanResponseSchema,
  GetPlansSettingsResponseSchema,
  GetPollRequestSchema,
  GetPollResponseSchema,
  InviteCoupleRequestSchema,
  InviteCoupleResponseSchema,
  InviteToPlanRequestSchema,
  InviteToPlanResponseSchema,
  InviteToPollRequestSchema,
  InviteToPollResponseSchema,
  LeavePlanResponseSchema,
  LeavePollResponseSchema,
  ListAnniversariesResponseSchema,
  ListBirthdaysResponseSchema,
  ListCountdownsResponseSchema,
  ListFreeAnswersResponseSchema,
  ListFreeFriendsResponseSchema,
  ListPlansRequestSchema,
  ListPlansResponseSchema,
  ListPollsResponseSchema,
  MilestoneKind,
  PlanListFilter,
  PlanRole,
  PlanStatus,
  PollAnswer,
  PollStatus,
  ReopenPollResponseSchema,
  RespondCoupleInviteRequestSchema,
  RespondCoupleInviteResponseSchema,
  RespondToPlanRequestSchema,
  RespondToPlanResponseSchema,
  Rsvp,
  SetFreeStatusRequestSchema,
  SetFreeStatusResponseSchema,
  StartFriendshipCounterRequestSchema,
  StartFriendshipCounterResponseSchema,
  UpdateChecklistItemRequestSchema,
  UpdateChecklistItemResponseSchema,
  UpdatePlansSettingsRequestSchema,
  UpdatePlansSettingsResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/plans/v1/plans_pb.ts";
import { ListFriendsResponseSchema } from "../../../../../packages/api/src/gen/tokuly/social/v1/social_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { getPlansRuntimeSnapshotForTests, plansHandlers } from "../features/plans.ts";
import { runForget } from "../lifecycle.ts";
import { resetAuthGenForTests } from "../rpc.ts";
import { readVault, upsertAccountInVault, writeVault } from "../vault.ts";

function createMemoryStore(initial: Record<string, string> = {}): Store {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get: (k) => map.get(k) ?? null,
    set: (k, v) => {
      map.set(k, v);
    },
    forget: (k) => {
      map.delete(k);
    },
    has: (k) => map.has(k),
    locked: () => false,
    unlock: async (k) => map.get(k) ?? null,
    protect: async () => {},
    unprotect: async () => {},
    keepKey: async () => {},
    key: async () => null,
  };
}

function createAuthedStore(
  serverUrl: string,
  accountId = "u_me",
  handle = "me",
  token = "tok_plans_test",
): Store {
  const store = createMemoryStore();
  let vault = readVault(store);
  vault = upsertAccountInVault(
    vault,
    serverUrl,
    {
      accountId,
      handle,
      displayName: "Me",
      avatarUrl: "",
      token,
      refreshToken: "ref_plans_test",
      sessionId: "sess_plans_1",
      updatedAt: 1000,
    },
    true,
  );
  writeVault(store, vault);
  return store;
}

function assertJsonSafeFlatValue(value: unknown, path = "root"): void {
  expect(typeof value).not.toBe("bigint");
  expect(value).not.toBeUndefined();
  if (Array.isArray(value)) {
    for (let idx = 0; idx < value.length; idx += 1) {
      assertJsonSafeFlatValue(value[idx], `${path}[${idx}]`);
    }
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      assertJsonSafeFlatValue(v, `${path}.${k}`);
    }
  }
}

function connectErrorResponse(
  status: number,
  code: string,
  message: string,
  tokulyCode = "",
): Response {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (tokulyCode) headers["x-tokuly-error"] = tokulyCode;
  return new Response(JSON.stringify({ code, message }), { status, headers });
}

describe("plans data handlers", () => {
  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  it("exports uniquely prefixed plansHandlers", () => {
    const keys = Object.keys(plansHandlers).sort();
    expect(keys.every((k) => k.startsWith("plans"))).toBe(true);
    expect(keys).toEqual([
      "plansAddChecklistItem",
      "plansAnswerFreeStatus",
      "plansCancelOrDeleteItem",
      "plansClearFreeStatus",
      "plansCreateCountdown",
      "plansCreatePlan",
      "plansCreatePoll",
      "plansDeleteCountdown",
      "plansEndAnniversary",
      "plansFinalizePoll",
      "plansInviteParticipants",
      "plansLoadDetail",
      "plansLoadFreeBoard",
      "plansLoadFriends",
      "plansLoadOverview",
      "plansOpenFriendChat",
      "plansRespondCoupleInvite",
      "plansRespondRsvp",
      "plansSetFreeStatus",
      "plansStartAnniversary",
      "plansToggleChecklistItem",
      "plansTogglePollClosed",
      "plansToggleShareBirthday",
      "plansVotePoll",
    ]);
  });

  it("loads plans overview, free board, creates items, handles details, RSVP, poll voting, and forgets on signout", async () => {
    const calls: Array<{ path: string; payload: Record<string, unknown> }> = [];
    const tsDec = create(TimestampSchema, { seconds: 1797242400n, nanos: 0 }); // 2026-12-14 10:00Z = 19:00 JST
    const tsEnd = create(TimestampSchema, { seconds: 1797249600n, nanos: 0 }); // 2026-12-14 12:00Z = 21:00 JST

    let currentPollStatus = PollStatus.OPEN;
    let shareBirthday = false;

    const samplePlan = {
      id: "plan_1",
      title: "放課後カラオケ",
      emoji: "🎤",
      description: "渋谷で歌おう",
      time: {
        start: { case: "startAt" as const, value: tsDec },
        end: { case: "endAt" as const, value: tsEnd },
        timeZone: "Asia/Tokyo",
      },
      place: { name: "渋谷カラオケ館", address: "東京都渋谷区" },
      status: PlanStatus.ACTIVE,
      hostUserId: "u_me",
      guestsCanInvite: true,
      capacity: 6,
      remindDayBefore: true,
      remindMinutesBefore: 60,
      currency: "JPY",
      counts: { going: 2, maybe: 1, declined: 0, invited: 1, waitlisted: 0 },
      participants: [
        {
          user: { id: "u_me", handle: "me", displayName: "Me" },
          role: PlanRole.HOST,
          rsvp: Rsvp.GOING,
          comment: "主催です",
          waitlistPosition: 0,
        },
        {
          user: { id: "u_alice", handle: "alice", displayName: "Alice" },
          role: PlanRole.GUEST,
          rsvp: Rsvp.GOING,
          comment: "行く！",
          waitlistPosition: 0,
        },
        {
          user: { id: "u_bot", handle: "helperbot", displayName: "Bot", bot: true },
          role: PlanRole.GUEST,
          rsvp: Rsvp.INVITED,
          comment: "",
          waitlistPosition: 0,
        },
      ],
      myRole: PlanRole.HOST,
      myRsvp: Rsvp.GOING,
      checklist: [
        {
          id: "chk_1",
          planId: "plan_1",
          kind: ChecklistKind.BRING,
          text: "会員証",
          createdByUserId: "u_me",
          claimedByUserId: "u_me",
          done: false,
        },
      ],
      checklistCount: 1,
      checklistDoneCount: 0,
      expenseCount: 0,
      commentCount: 2,
      pollId: "",
      cancelReason: "",
      over: false,
    };

    const samplePoll = {
      id: "poll_1",
      shortId: "p1short",
      title: "忘年会の日程調整",
      description: "どこがいい？",
      creator: { id: "u_me", handle: "me", displayName: "Me" },
      timeZone: "Asia/Tokyo",
      slots: [
        {
          id: "slot_1",
          start: { case: "date" as const, value: "2026-12-20" },
          yesCount: 2,
          maybeCount: 1,
          noCount: 0,
          myAnswer: PollAnswer.YES,
        },
        {
          id: "slot_2",
          start: { case: "date" as const, value: "2026-12-21" },
          yesCount: 1,
          maybeCount: 0,
          noCount: 1,
          myAnswer: PollAnswer.UNSPECIFIED,
        },
      ],
      status: currentPollStatus,
      openToFriends: true,
      deadline: tsDec,
      participants: [
        {
          user: { id: "u_alice", handle: "alice", displayName: "Alice" },
          invited: true,
          answers: [{ slotId: "slot_1", answer: PollAnswer.YES }],
          comment: "20日◎",
        },
      ],
      participantCount: 2,
      answeredCount: 1,
      bestSlotId: "slot_1",
      finalSlotId: "",
      planId: "",
      mine: true,
      answeredByMe: false,
    };

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        expect(req.headers.get("authorization")).toBe("Bearer tok_plans_test");
        expect(req.headers.get("content-type")).toBe("application/proto");
        const raw = new Uint8Array(await req.arrayBuffer());

        const ok = <S extends Parameters<typeof toBinary>[0]>(
          schema: S,
          msg: Parameters<typeof toBinary<S>>[1],
        ) =>
          new Response(toBinary(schema, msg).slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });

        switch (url.pathname) {
          case "/tokuly.social.v1.FriendService/ListFriends": {
            return ok(
              ListFriendsResponseSchema,
              create(ListFriendsResponseSchema, {
                total: 2,
                friends: [
                  { user: { id: "u_alice", handle: "alice", displayName: "Alice" } },
                  { user: { id: "u_bot", handle: "helperbot", displayName: "Bot", bot: true } },
                ],
              }),
            );
          }

          case "/tokuly.plans.v1.PlanService/ListPlans": {
            const d = fromBinary(ListPlansRequestSchema, raw);
            calls.push({ path: url.pathname, payload: { filter: d.filter } });
            return ok(
              ListPlansResponseSchema,
              create(ListPlansResponseSchema, {
                plans: d.filter === PlanListFilter.PAST ? [] : [samplePlan],
              }),
            );
          }

          case "/tokuly.plans.v1.PollService/ListPolls": {
            calls.push({ path: url.pathname, payload: {} });
            return ok(
              ListPollsResponseSchema,
              create(ListPollsResponseSchema, {
                polls: [{ ...samplePoll, status: currentPollStatus }],
              }),
            );
          }

          case "/tokuly.plans.v1.AnniversaryService/ListCountdowns": {
            return ok(
              ListCountdownsResponseSchema,
              create(ListCountdownsResponseSchema, {
                countdowns: [
                  {
                    id: "cd_1",
                    owner: { id: "u_me", handle: "me", displayName: "Me" },
                    title: "冬休み",
                    emoji: "⛄",
                    date: "2026-12-25",
                    repeatsYearly: false,
                    nextDate: "2026-12-25",
                    daysLeft: 24,
                    sharing: CountdownSharing.PROFILE,
                  },
                ],
              }),
            );
          }

          case "/tokuly.plans.v1.AnniversaryService/ListAnniversaries": {
            return ok(
              ListAnniversariesResponseSchema,
              create(ListAnniversariesResponseSchema, {
                anniversaries: [
                  {
                    id: "anniv_1",
                    kind: AnniversaryKind.COUPLE,
                    status: AnniversaryStatus.PENDING,
                    partner: { id: "u_alice", handle: "alice", displayName: "Alice" },
                    startDate: "2026-10-01",
                    countStartDay: true,
                    days: 62,
                    title: "記念日",
                    emoji: "💞",
                    invitedByMe: false,
                    upcoming: [
                      {
                        kind: MilestoneKind.DAYS,
                        number: 100,
                        date: "2027-01-08",
                        daysLeft: 38,
                        label: { ja: "100日記念日", en: "100 days" },
                      },
                    ],
                  },
                ],
              }),
            );
          }

          case "/tokuly.plans.v1.AnniversaryService/ListBirthdays": {
            return ok(
              ListBirthdaysResponseSchema,
              create(ListBirthdaysResponseSchema, {
                birthdays: [
                  {
                    user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                    month: 12,
                    day: 28,
                    nextDate: "2026-12-28",
                    daysLeft: 27,
                  },
                ],
              }),
            );
          }

          case "/tokuly.plans.v1.AnniversaryService/GetPlansSettings": {
            return ok(
              GetPlansSettingsResponseSchema,
              create(GetPlansSettingsResponseSchema, {
                settings: { shareBirthday },
              }),
            );
          }

          case "/tokuly.plans.v1.AnniversaryService/UpdatePlansSettings": {
            const d = fromBinary(UpdatePlansSettingsRequestSchema, raw);
            shareBirthday = Boolean(d.shareBirthday);
            return ok(
              UpdatePlansSettingsResponseSchema,
              create(UpdatePlansSettingsResponseSchema, {
                settings: { shareBirthday },
              }),
            );
          }

          case "/tokuly.plans.v1.CalendarService/GetCalendar": {
            const d = fromBinary(GetCalendarRequestSchema, raw);
            calls.push({ path: url.pathname, payload: { month: d.month, timeZone: d.timeZone } });
            return ok(
              GetCalendarResponseSchema,
              create(GetCalendarResponseSchema, {
                entries: [
                  {
                    kind: CalendarEntryKind.PLAN,
                    date: "2026-12-14",
                    startAt: tsDec,
                    title: "放課後カラオケ",
                    emoji: "🎤",
                    refId: "plan_1",
                    rsvp: Rsvp.GOING,
                  },
                  {
                    kind: CalendarEntryKind.POLL_DEADLINE,
                    date: "2026-12-14",
                    title: "忘年会の日程調整",
                    emoji: "🗳️",
                    refId: "poll_1",
                  },
                ],
              }),
            );
          }

          case "/tokuly.plans.v1.FreeService/ListFreeFriends": {
            return ok(
              ListFreeFriendsResponseSchema,
              create(ListFreeFriendsResponseSchema, {
                mine: {
                  id: "free_me",
                  user: { id: "u_me", handle: "me", displayName: "Me" },
                  window: FreeWindow.NOW,
                  startsAt: tsDec,
                  endsAt: tsEnd,
                  note: "カフェ行く？",
                  areaName: "渋谷あたり",
                  freeNow: true,
                  audience: FreeAudience.FRIENDS,
                  answerCount: 1,
                },
                statuses: [
                  {
                    id: "free_alice",
                    user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                    window: FreeWindow.TONIGHT,
                    startsAt: tsDec,
                    endsAt: tsEnd,
                    note: "暇してる〜",
                    areaName: "新宿",
                    freeNow: true,
                    answeredByMe: false,
                  },
                ],
              }),
            );
          }

          case "/tokuly.plans.v1.FreeService/ListFreeAnswers": {
            return ok(
              ListFreeAnswersResponseSchema,
              create(ListFreeAnswersResponseSchema, {
                answers: [
                  {
                    user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                    message: "今から行ける！",
                    createdAt: tsDec,
                  },
                ],
              }),
            );
          }

          case "/tokuly.plans.v1.FreeService/SetFreeStatus": {
            const d = fromBinary(SetFreeStatusRequestSchema, raw);
            calls.push({
              path: url.pathname,
              payload: {
                window: d.window,
                note: d.note,
                areaName: d.areaName,
                audience: d.audience,
                hasStartsAt: Boolean(d.startsAt),
                hasEndsAt: Boolean(d.endsAt),
              },
            });
            return ok(
              SetFreeStatusResponseSchema,
              create(SetFreeStatusResponseSchema, {
                status: {
                  id: "free_me_2",
                  window: d.window,
                  note: d.note,
                  areaName: d.areaName,
                  audience: d.audience,
                  freeNow: true,
                },
              }),
            );
          }

          case "/tokuly.plans.v1.FreeService/ClearFreeStatus": {
            return ok(ClearFreeStatusResponseSchema, create(ClearFreeStatusResponseSchema, {}));
          }

          case "/tokuly.plans.v1.FreeService/AnswerFreeStatus": {
            const d = fromBinary(AnswerFreeStatusRequestSchema, raw);
            calls.push({ path: url.pathname, payload: { userId: d.userId, message: d.message } });
            return ok(
              AnswerFreeStatusResponseSchema,
              create(AnswerFreeStatusResponseSchema, {
                status: {
                  id: "free_alice",
                  user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  areaName: "新宿",
                },
                planDraft: {
                  place: { name: "新宿駅", placeId: "", address: "" },
                },
              }),
            );
          }

          case "/tokuly.chat.v1.ConversationService/OpenDirect": {
            return ok(
              OpenDirectResponseSchema,
              create(OpenDirectResponseSchema, {
                conversation: { id: "conv_alice_1" },
              }),
            );
          }

          case "/tokuly.plans.v1.PlanService/CreatePlan": {
            const d = fromBinary(CreatePlanRequestSchema, raw);
            calls.push({
              path: url.pathname,
              payload: {
                title: d.title,
                startCase: d.time?.start.case,
                capacity: d.capacity,
                inviteeIds: d.inviteeIds,
              },
            });
            return ok(
              CreatePlanResponseSchema,
              create(CreatePlanResponseSchema, {
                plan: { ...samplePlan, id: "plan_created", title: d.title },
              }),
            );
          }

          case "/tokuly.plans.v1.PollService/CreatePoll": {
            const d = fromBinary(CreatePollRequestSchema, raw);
            calls.push({
              path: url.pathname,
              payload: {
                title: d.title,
                slotCount: d.slots.length,
                hasDeadline: Boolean(d.deadline),
              },
            });
            return ok(
              CreatePollResponseSchema,
              create(CreatePollResponseSchema, {
                poll: { ...samplePoll, id: "poll_created", title: d.title },
              }),
            );
          }

          case "/tokuly.plans.v1.AnniversaryService/CreateCountdown": {
            const d = fromBinary(CreateCountdownRequestSchema, raw);
            calls.push({ path: url.pathname, payload: { title: d.title, date: d.date } });
            return ok(
              CreateCountdownResponseSchema,
              create(CreateCountdownResponseSchema, {
                countdown: {
                  id: "cd_created",
                  title: d.title,
                  date: d.date,
                  nextDate: d.date,
                  daysLeft: 10,
                },
              }),
            );
          }

          case "/tokuly.plans.v1.AnniversaryService/StartFriendshipCounter": {
            const d = fromBinary(StartFriendshipCounterRequestSchema, raw);
            calls.push({ path: url.pathname, payload: { userId: d.userId } });
            return ok(
              StartFriendshipCounterResponseSchema,
              create(StartFriendshipCounterResponseSchema, {
                anniversary: { id: "anniv_friend_1", kind: AnniversaryKind.FRIENDSHIP },
              }),
            );
          }

          case "/tokuly.plans.v1.AnniversaryService/InviteCouple": {
            const d = fromBinary(InviteCoupleRequestSchema, raw);
            calls.push({ path: url.pathname, payload: { userId: d.userId } });
            return ok(
              InviteCoupleResponseSchema,
              create(InviteCoupleResponseSchema, {
                anniversary: { id: "anniv_couple_1", kind: AnniversaryKind.COUPLE },
              }),
            );
          }

          case "/tokuly.plans.v1.AnniversaryService/RespondCoupleInvite": {
            const d = fromBinary(RespondCoupleInviteRequestSchema, raw);
            calls.push({
              path: url.pathname,
              payload: { anniversaryId: d.anniversaryId, accept: d.accept },
            });
            return ok(
              RespondCoupleInviteResponseSchema,
              create(RespondCoupleInviteResponseSchema, {
                anniversary: { id: d.anniversaryId, status: AnniversaryStatus.ACTIVE },
              }),
            );
          }

          case "/tokuly.plans.v1.AnniversaryService/DeleteCountdown": {
            const d = fromBinary(DeleteCountdownRequestSchema, raw);
            calls.push({ path: url.pathname, payload: { countdownId: d.countdownId } });
            return ok(DeleteCountdownResponseSchema, create(DeleteCountdownResponseSchema, {}));
          }

          case "/tokuly.plans.v1.AnniversaryService/EndAnniversary": {
            const d = fromBinary(EndAnniversaryRequestSchema, raw);
            calls.push({ path: url.pathname, payload: { anniversaryId: d.anniversaryId } });
            return ok(EndAnniversaryResponseSchema, create(EndAnniversaryResponseSchema, {}));
          }

          case "/tokuly.plans.v1.AnniversaryService/GetCountdown": {
            const d = fromBinary(GetCountdownRequestSchema, raw);
            return ok(
              GetCountdownResponseSchema,
              create(GetCountdownResponseSchema, {
                countdown: {
                  id: d.countdownId,
                  owner: { id: "u_me", handle: "me", displayName: "Me" },
                  title: "冬休み",
                  emoji: "⛄",
                  date: "2026-12-25",
                  nextDate: "2026-12-25",
                  daysLeft: 24,
                  sharing: CountdownSharing.PROFILE,
                },
              }),
            );
          }

          case "/tokuly.plans.v1.PlanService/GetPlan": {
            const d = fromBinary(GetPlanRequestSchema, raw);
            if (d.planId === "poll_fallback_id") {
              return connectErrorResponse(404, "not_found", "PLAN_NOT_FOUND", "PLAN_NOT_FOUND");
            }
            return ok(
              GetPlanResponseSchema,
              create(GetPlanResponseSchema, {
                plan: { ...samplePlan, id: d.planId },
              }),
            );
          }

          case "/tokuly.plans.v1.PollService/GetPoll": {
            const d = fromBinary(GetPollRequestSchema, raw);
            return ok(
              GetPollResponseSchema,
              create(GetPollResponseSchema, {
                poll: { ...samplePoll, id: d.pollId, status: currentPollStatus },
              }),
            );
          }

          case "/tokuly.plans.v1.PlanService/RespondToPlan": {
            const d = fromBinary(RespondToPlanRequestSchema, raw);
            calls.push({
              path: url.pathname,
              payload: { planId: d.planId, rsvp: d.rsvp, comment: d.comment },
            });
            return ok(
              RespondToPlanResponseSchema,
              create(RespondToPlanResponseSchema, {
                plan: { ...samplePlan, myRsvp: d.rsvp },
                rsvp: d.rsvp,
              }),
            );
          }

          case "/tokuly.plans.v1.PollService/AnswerPoll": {
            const d = fromBinary(AnswerPollRequestSchema, raw);
            calls.push({
              path: url.pathname,
              payload: {
                pollId: d.pollId,
                answers: d.answers.map((a) => ({ slotId: a.slotId, answer: a.answer })),
                comment: d.comment,
              },
            });
            return ok(
              AnswerPollResponseSchema,
              create(AnswerPollResponseSchema, {
                poll: { ...samplePoll, id: d.pollId, answeredByMe: true },
              }),
            );
          }

          case "/tokuly.plans.v1.PollService/FinalizePoll": {
            const d = fromBinary(FinalizePollRequestSchema, raw);
            calls.push({
              path: url.pathname,
              payload: { pollId: d.pollId, slotId: d.slotId },
            });
            currentPollStatus = PollStatus.FINALIZED;
            return ok(
              FinalizePollResponseSchema,
              create(FinalizePollResponseSchema, {
                poll: { ...samplePoll, status: PollStatus.FINALIZED, planId: "plan_from_poll" },
                plan: { ...samplePlan, id: "plan_from_poll", pollId: d.pollId },
              }),
            );
          }

          case "/tokuly.plans.v1.PollService/ClosePoll": {
            currentPollStatus = PollStatus.CLOSED;
            return ok(
              ClosePollResponseSchema,
              create(ClosePollResponseSchema, {
                poll: { ...samplePoll, status: PollStatus.CLOSED },
              }),
            );
          }

          case "/tokuly.plans.v1.PollService/ReopenPoll": {
            currentPollStatus = PollStatus.OPEN;
            return ok(
              ReopenPollResponseSchema,
              create(ReopenPollResponseSchema, {
                poll: { ...samplePoll, status: PollStatus.OPEN },
              }),
            );
          }

          case "/tokuly.plans.v1.PlanService/InviteToPlan": {
            const d = fromBinary(InviteToPlanRequestSchema, raw);
            calls.push({ path: url.pathname, payload: { userIds: d.userIds } });
            return ok(
              InviteToPlanResponseSchema,
              create(InviteToPlanResponseSchema, {
                plan: samplePlan,
                invitedCount: d.userIds.length,
              }),
            );
          }

          case "/tokuly.plans.v1.PollService/InviteToPoll": {
            const d = fromBinary(InviteToPollRequestSchema, raw);
            return ok(
              InviteToPollResponseSchema,
              create(InviteToPollResponseSchema, {
                poll: samplePoll,
                invitedCount: d.userIds.length,
              }),
            );
          }

          case "/tokuly.plans.v1.PlanService/AddChecklistItem": {
            const d = fromBinary(AddChecklistItemRequestSchema, raw);
            return ok(
              AddChecklistItemResponseSchema,
              create(AddChecklistItemResponseSchema, {
                item: { id: "chk_2", planId: d.planId, kind: d.kind, text: d.text, done: false },
              }),
            );
          }

          case "/tokuly.plans.v1.PlanService/UpdateChecklistItem": {
            const d = fromBinary(UpdateChecklistItemRequestSchema, raw);
            return ok(
              UpdateChecklistItemResponseSchema,
              create(UpdateChecklistItemResponseSchema, {
                item: { id: d.itemId, done: Boolean(d.done) },
              }),
            );
          }

          case "/tokuly.plans.v1.PlanService/CancelPlan": {
            const d = fromBinary(CancelPlanRequestSchema, raw);
            return ok(
              CancelPlanResponseSchema,
              create(CancelPlanResponseSchema, {
                plan: { ...samplePlan, status: PlanStatus.CANCELLED, cancelReason: d.reason },
              }),
            );
          }

          case "/tokuly.plans.v1.PlanService/LeavePlan": {
            return ok(LeavePlanResponseSchema, create(LeavePlanResponseSchema, {}));
          }

          case "/tokuly.plans.v1.PollService/DeletePoll": {
            const d = fromBinary(DeletePollRequestSchema, raw);
            calls.push({ path: url.pathname, payload: { pollId: d.pollId } });
            return ok(DeletePollResponseSchema, create(DeletePollResponseSchema, {}));
          }

          case "/tokuly.plans.v1.PollService/LeavePoll": {
            return ok(LeavePollResponseSchema, create(LeavePollResponseSchema, {}));
          }

          default:
            return connectErrorResponse(404, "not_found", `Unhandled: ${url.pathname}`);
        }
      },
    });

    try {
      const origin = `http://127.0.0.1:${server.port}`;
      const store = createAuthedStore(origin);

      // 1. Overview (including calendar, minor filtering)
      const overview = await plansHandlers.plansLoadOverview(
        [1, "upcoming", "2026-12", true],
        store,
      );
      assertJsonSafeFlatValue(overview);
      expect(overview.error).toBe("");
      expect(overview.plans).toHaveLength(1);
      expect(overview.plans[0]).toMatchObject({
        id: "plan_1",
        title: "放課後カラオケ",
        placeName: "渋谷カラオケ館",
        goingCount: 2,
      });
      expect(overview.polls).toHaveLength(1);
      expect(overview.openPollsWaitingCount).toBe(1);
      expect(overview.countdowns).toHaveLength(1);
      expect(overview.anniversaries).toHaveLength(1);
      expect(overview.birthdays).toHaveLength(1);
      expect(overview.calendarMonth).toBe("2026-12");
      expect(overview.prevCalendarMonth).toBe("2026-11");
      expect(overview.nextCalendarMonth).toBe("2027-01");
      expect(overview.calendarEntries).toHaveLength(2);
      expect(overview.myFreeActive).toBe(true);
      expect(overview.freeFriendsCount).toBe(1);

      // 2. Friends list respects isMinor bot filtering
      const friendsAdult = await plansHandlers.plansLoadFriends([1, false], store);
      expect(friendsAdult.friends).toHaveLength(2);
      const friendsMinor = await plansHandlers.plansLoadFriends([1, true], store);
      expect(friendsMinor.friends).toHaveLength(1);
      expect(friendsMinor.friends[0]?.userId).toBe("u_alice");

      // 3. Free board & mutations
      const freeBoard = await plansHandlers.plansLoadFreeBoard([1, true], store);
      assertJsonSafeFlatValue(freeBoard);
      expect(freeBoard.hasMine).toBe(true);
      expect(freeBoard.mine.note).toBe("カフェ行く？");
      expect(freeBoard.statuses).toHaveLength(1);
      expect(freeBoard.answers).toHaveLength(1);

      const setFreeCustom = await plansHandlers.plansSetFreeStatus(
        ["custom", "駅前にいるよ", "渋谷", "friends", "", 1796120000000],
        store,
      );
      expect(setFreeCustom.ok).toBe(true);
      expect(calls.at(-1)?.payload).toMatchObject({
        window: FreeWindow.CUSTOM,
        hasStartsAt: true,
        hasEndsAt: true,
      });

      const answerFree = await plansHandlers.plansAnswerFreeStatus(
        ["u_alice", "すぐ向かう！", true],
        store,
      );
      assertJsonSafeFlatValue(answerFree);
      expect(answerFree).toMatchObject({
        ok: true,
        conversationId: "conv_alice_1",
        suggestedPlace: "新宿駅",
      });

      const openChat = await plansHandlers.plansOpenFriendChat(["u_alice"], store);
      expect(openChat).toEqual({
        ok: true,
        conversationId: "conv_alice_1",
        routePath: "/chat/conv_alice_1",
        error: "",
      });

      expect((await plansHandlers.plansClearFreeStatus([], store)).ok).toBe(true);

      // 4. Creation handlers
      const createdPlan = await plansHandlers.plansCreatePlan(
        [
          "クリスマス会",
          "🎄",
          "ケーキ持参",
          "time",
          "2026-12-24",
          "18:30",
          "渋谷",
          "東京都渋谷区",
          "u_alice",
          "8",
          true,
          1796120000000,
        ],
        store,
      );
      assertJsonSafeFlatValue(createdPlan);
      expect(createdPlan).toMatchObject({
        ok: true,
        itemType: "plan",
        itemId: "plan_created",
        routePath: "/plans/plan_created",
      });
      expect(calls.at(-1)?.payload).toMatchObject({
        title: "クリスマス会",
        startCase: "startAt",
        capacity: 8,
        inviteeIds: ["u_alice"],
      });

      const createdPoll = await plansHandlers.plansCreatePoll(
        [
          "新年会",
          "候補日を選んでね",
          "2027-01-10, 2027-01-11",
          "19:00",
          true,
          "2027-01-05",
          "u_alice",
          1796120000000,
        ],
        store,
      );
      expect(createdPoll).toMatchObject({
        ok: true,
        itemType: "poll",
        itemId: "poll_created",
        routePath: "/plans/poll:poll_created",
      });

      const createdCd = await plansHandlers.plansCreateCountdown(
        ["テスト", "📝", "2027-02-01", false, "profile", ""],
        store,
      );
      expect(createdCd).toMatchObject({
        ok: true,
        itemType: "countdown",
        itemId: "cd_created",
        routePath: "/plans/countdown:cd_created",
      });

      const startedAnniv = await plansHandlers.plansStartAnniversary(
        ["friendship", "u_alice", "2026-04-01"],
        store,
      );
      expect(startedAnniv.ok).toBe(true);
      expect((await plansHandlers.plansRespondCoupleInvite(["anniv_1", true], store)).ok).toBe(
        true,
      );
      expect((await plansHandlers.plansToggleShareBirthday([true], store)).ok).toBe(true);

      // 5. Detail lookup modes: plan, poll:<id>, unprefixed fallback, countdown:<id>, anniv:<id>
      const planDetail = await plansHandlers.plansLoadDetail([1, "plan_1", true], store);
      assertJsonSafeFlatValue(planDetail);
      expect(planDetail.found).toBe(true);
      expect(planDetail.itemType).toBe("plan");
      // Bot participant redacted under isMinor=true
      expect(planDetail.participants.some((p) => p.userId === "u_bot")).toBe(false);
      expect(planDetail.checklist).toHaveLength(1);

      const pollDetail = await plansHandlers.plansLoadDetail([1, "poll:poll_1", false], store);
      assertJsonSafeFlatValue(pollDetail);
      expect(pollDetail.found).toBe(true);
      expect(pollDetail.itemType).toBe("poll");
      expect(pollDetail.pollSlots).toHaveLength(2);

      const pollFallbackDetail = await plansHandlers.plansLoadDetail(
        [1, "poll_fallback_id", false],
        store,
      );
      expect(pollFallbackDetail.found).toBe(true);
      expect(pollFallbackDetail.itemType).toBe("poll");

      const cdDetail = await plansHandlers.plansLoadDetail([1, "countdown:cd_1", false], store);
      expect(cdDetail.found).toBe(true);
      expect(cdDetail.itemType).toBe("countdown");

      const annivDetail = await plansHandlers.plansLoadDetail([1, "anniv:anniv_1", false], store);
      expect(annivDetail.found).toBe(true);
      expect(annivDetail.itemType).toBe("anniversary");

      // 6. RSVP, Poll voting (preserving existing slot_1 YES while voting slot_2 MAYBE!), finalize, checklist, cancel/delete
      const rsvpRes = await plansHandlers.plansRespondRsvp(
        ["plan_1", "maybe", "ちょっと遅れるかも"],
        store,
      );
      expect(rsvpRes).toMatchObject({ ok: true, rsvp: "maybe" });

      const voteRes = await plansHandlers.plansVotePoll(
        ["poll_1", "slot_2", "maybe", "21日も△"],
        store,
      );
      expect(voteRes.ok).toBe(true);
      expect(calls.at(-1)?.payload).toEqual({
        pollId: "poll_1",
        answers: [
          { slotId: "slot_1", answer: PollAnswer.YES },
          { slotId: "slot_2", answer: PollAnswer.MAYBE },
        ],
        comment: "21日も△",
      });

      expect((await plansHandlers.plansTogglePollClosed(["poll_1", true], store)).ok).toBe(true);
      expect((await plansHandlers.plansTogglePollClosed(["poll_1", false], store)).ok).toBe(true);

      const finalizeRes = await plansHandlers.plansFinalizePoll(
        ["poll_1", "slot_1", "渋谷", "決定！"],
        store,
      );
      expect(finalizeRes).toMatchObject({ ok: true, routePath: "/plans/plan_from_poll" });

      expect(
        (await plansHandlers.plansInviteParticipants(["plan", "plan_1", "u_alice"], store)).ok,
      ).toBe(true);
      expect(
        (await plansHandlers.plansAddChecklistItem(["plan_1", "todo", "予約確認"], store)).ok,
      ).toBe(true);
      expect((await plansHandlers.plansToggleChecklistItem(["chk_1", true], store)).ok).toBe(true);

      expect(
        (
          await plansHandlers.plansCancelOrDeleteItem(
            ["plan", "plan_1", "cancel", "雨天中止"],
            store,
          )
        ).ok,
      ).toBe(true);
      expect(
        (await plansHandlers.plansCancelOrDeleteItem(["poll", "poll_1", "delete", ""], store)).ok,
      ).toBe(true);
      expect((await plansHandlers.plansDeleteCountdown(["cd_1"], store)).ok).toBe(true);
      expect((await plansHandlers.plansEndAnniversary(["anniv_1"], store)).ok).toBe(true);

      // 7. runForget() resets all cached state cleanly
      expect(getPlansRuntimeSnapshotForTests().cachedPlans).toBeGreaterThan(0);
      expect(getPlansRuntimeSnapshotForTests().deletedPollIds).toContain("poll_1");
      runForget();
      expect(getPlansRuntimeSnapshotForTests()).toEqual({
        accountId: "",
        cachedPlans: 0,
        cachedPolls: 0,
        deletedPlanIds: [],
        deletedPollIds: [],
        deletedCountdownIds: [],
        endedAnniversaryIds: [],
      });
    } finally {
      server.stop(true);
    }
  });

  it("handles unauthenticated store, client validation, localized Tokuly error codes, and offline faults cleanly", async () => {
    const emptyStore = createMemoryStore();
    const unauthOverview = await plansHandlers.plansLoadOverview(
      [1, "upcoming", "2026-12"],
      emptyStore,
    );
    assertJsonSafeFlatValue(unauthOverview);
    expect(unauthOverview.plans).toEqual([]);
    expect(unauthOverview.error.length).toBeGreaterThan(0);

    const unauthFree = await plansHandlers.plansLoadFreeBoard([1], emptyStore);
    assertJsonSafeFlatValue(unauthFree);
    expect(unauthFree.error.length).toBeGreaterThan(0);

    const unauthDetail = await plansHandlers.plansLoadDetail([1, "plan_1"], emptyStore);
    assertJsonSafeFlatValue(unauthDetail);
    expect(unauthDetail.found).toBe(false);
    expect(unauthDetail.error.length).toBeGreaterThan(0);

    // Client-side validation checks
    expect(
      (
        await plansHandlers.plansCreatePlan(
          ["", "🎉", "", "tbd", "", "", "", "", "", "", true, 1000],
          emptyStore,
        )
      ).error,
    ).toContain("タイトル");
    expect(
      (
        await plansHandlers.plansCreatePoll(
          ["テスト", "", "invalid-date", "", true, "", "", 1000],
          emptyStore,
        )
      ).error,
    ).toContain("YYYY-MM-DD");
    expect(
      (await plansHandlers.plansSetFreeStatus(["now", "", "", "chosen", "", 1000], emptyStore))
        .error,
    ).toContain("1人以上");
    expect(
      (await plansHandlers.plansRespondRsvp(["plan_1", "bogus", ""], emptyStore)).error,
    ).toContain("出欠");

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      async fetch(req) {
        const url = new URL(req.url);
        if (url.pathname === "/tokuly.plans.v1.PollService/GetPoll") {
          const d = fromBinary(GetPollRequestSchema, new Uint8Array(await req.arrayBuffer()));
          if (d.pollId !== "poll_1") {
            return connectErrorResponse(404, "not_found", "POLL_NOT_FOUND", "POLL_NOT_FOUND");
          }
          const bytes = toBinary(
            GetPollResponseSchema,
            create(GetPollResponseSchema, {
              poll: {
                id: "poll_1",
                title: "締め切り済み",
                status: PollStatus.CLOSED,
                slots: [
                  {
                    id: "slot_1",
                    start: { case: "date", value: "2026-12-20" },
                  },
                ],
              },
            }),
          );
          return new Response(bytes.slice(), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });
        }
        if (url.pathname === "/tokuly.plans.v1.PlanService/RespondToPlan") {
          return connectErrorResponse(400, "invalid_argument", "HOST_IS_GOING", "HOST_IS_GOING");
        }
        if (url.pathname === "/tokuly.plans.v1.PollService/AnswerPoll") {
          return connectErrorResponse(400, "failed_precondition", "POLL_CLOSED", "POLL_CLOSED");
        }
        if (url.pathname === "/tokuly.plans.v1.FreeService/AnswerFreeStatus") {
          return connectErrorResponse(
            400,
            "invalid_argument",
            "CANNOT_ANSWER_SELF",
            "CANNOT_ANSWER_SELF",
          );
        }
        return connectErrorResponse(404, "not_found", "PLAN_NOT_FOUND", "PLAN_NOT_FOUND");
      },
    });

    try {
      const origin = `http://127.0.0.1:${server.port}`;
      const store = createAuthedStore(origin);

      const hostDecline = await plansHandlers.plansRespondRsvp(["plan_1", "declined", ""], store);
      expect(hostDecline).toEqual({
        ok: false,
        message: "",
        rsvp: "",
        routePath: "",
        error: "主催者は「行く！」のままだよ",
      });

      const pollClosed = await plansHandlers.plansVotePoll(["poll_1", "slot_1", "yes", ""], store);
      expect(pollClosed.ok).toBe(false);
      expect(pollClosed.error).toBe("この日程調整はしめきられています。");

      const selfAsobo = await plansHandlers.plansAnswerFreeStatus(["u_me", "", false], store);
      expect(selfAsobo.ok).toBe(false);
      expect(selfAsobo.error).toBe("自分の「ひま」には送れません。");

      // Unprefixed detail when both Plan & Poll return 404 -> clean not-found without throwing
      const notFound = await plansHandlers.plansLoadDetail([1, "missing_id"], store);
      expect(notFound.found).toBe(false);
      expect(notFound.error).toBe("");
    } finally {
      server.stop(true);
    }
  });

  it("rethrows Exact bake errors instead of swallowing them", async () => {
    const store = createAuthedStore("http://127.0.0.1:9");
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      throw Object.assign(new Error("bake boundary"), { code: "bake" });
    }) as unknown as typeof fetch;

    try {
      await expect(
        plansHandlers.plansLoadOverview([1, "upcoming", "2026-12"], store),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(plansHandlers.plansLoadFreeBoard([1], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(plansHandlers.plansLoadDetail([1, "plan_1"], store)).rejects.toMatchObject({
        code: "bake",
      });
      await expect(
        plansHandlers.plansCreatePlan(
          ["タイトル", "🎉", "", "tbd", "", "", "", "", "", "", true, 1000],
          store,
        ),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(
        plansHandlers.plansRespondRsvp(["plan_1", "going", ""], store),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(
        plansHandlers.plansVotePoll(["poll_1", "slot_1", "yes", ""], store),
      ).rejects.toMatchObject({ code: "bake" });
      await expect(
        plansHandlers.plansSetFreeStatus(["now", "hi", "", "friends", "", 1000], store),
      ).rejects.toMatchObject({ code: "bake" });
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
