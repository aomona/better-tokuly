import { beforeEach, describe, expect, it } from "bun:test";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { TimestampSchema } from "@bufbuild/protobuf/wkt";
import {
  CommunityCategory,
  CommunityVisibility,
  JoinCommunityRequestSchema,
  JoinCommunityResponseSchema,
  LeaveCommunityRequestSchema,
  LeaveCommunityResponseSchema,
  ListDirectoryRequestSchema,
  ListDirectoryResponseSchema,
  ListSchoolCommunitiesResponseSchema,
  MembershipStatus,
} from "../../../../../packages/api/src/gen/tokuly/community/v1/community_pb.ts";
import {
  GetMeResponseSchema,
  UpdateProfileRequestSchema,
  UpdateProfileResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/identity/v1/identity_pb.ts";
import {
  AssignmentFilter,
  AssignmentUrgency,
  CheerStudyRequestSchema,
  CheerStudyResponseSchema,
  ClassStatus,
  CloseStudyRoomRequestSchema,
  CloseStudyRoomResponseSchema,
  ControlStudyRoomTimerRequestSchema,
  ControlStudyRoomTimerResponseSchema,
  CreateAssignmentRequestSchema,
  CreateAssignmentResponseSchema,
  CreateExamRequestSchema,
  CreateExamResponseSchema,
  CreateStudyRoomRequestSchema,
  CreateStudyRoomResponseSchema,
  CreateSubjectRequestSchema,
  CreateSubjectResponseSchema,
  CreateTermRequestSchema,
  CreateTermResponseSchema,
  DayKind,
  DeleteAssignmentRequestSchema,
  DeleteAssignmentResponseSchema,
  DeleteExamRequestSchema,
  DeleteExamResponseSchema,
  DeleteStudySessionRequestSchema,
  DeleteStudySessionResponseSchema,
  DeleteSubjectRequestSchema,
  DeleteSubjectResponseSchema,
  DeleteTimetableEntriesRequestSchema,
  DeleteTimetableEntriesResponseSchema,
  ExamStatus,
  GetCurrentStudySessionResponseSchema,
  GetDayRequestSchema,
  GetDayResponseSchema,
  GetNowResponseSchema,
  GetSchoolSettingsResponseSchema,
  GetStudyProgressResponseSchema,
  GetStudyRoomRequestSchema,
  GetStudyRoomResponseSchema,
  GetStudySummaryResponseSchema,
  GetTermRequestSchema,
  GetTermResponseSchema,
  HeartbeatStudySessionResponseSchema,
  JoinStudyRoomRequestSchema,
  JoinStudyRoomResponseSchema,
  LayoutPreset,
  LeaveStudyRoomResponseSchema,
  ListAssignmentsRequestSchema,
  ListAssignmentsResponseSchema,
  ListExamsResponseSchema,
  ListFriendTimetablesResponseSchema,
  ListLayoutPresetsResponseSchema,
  ListStudyingFriendsResponseSchema,
  ListStudyRoomsRequestSchema,
  ListStudyRoomsResponseSchema,
  ListStudySessionsResponseSchema,
  ListSubjectsResponseSchema,
  ListTermsResponseSchema,
  LogStudySessionRequestSchema,
  LogStudySessionResponseSchema,
  PauseStudySessionResponseSchema,
  PutExamSubjectRequestSchema,
  PutExamSubjectResponseSchema,
  PutTimetableEntriesRequestSchema,
  PutTimetableEntriesResponseSchema,
  ResumeStudySessionResponseSchema,
  RoomAudience,
  RoomReaction,
  RoomScope,
  SendStudyRoomReactionRequestSchema,
  SendStudyRoomReactionResponseSchema,
  SessionSource,
  SessionState,
  SetExamResultRequestSchema,
  SetExamResultResponseSchema,
  SetStudyRoomSubjectRequestSchema,
  SetStudyRoomSubjectResponseSchema,
  SkipStudyPhaseResponseSchema,
  StartStudySessionRequestSchema,
  StartStudySessionResponseSchema,
  StopStudySessionResponseSchema,
  StudyMode,
  StudyVisibility,
  TimerAction,
  TimerPhase,
  TimerState,
  TimetableAudience,
  UpdateAssignmentRequestSchema,
  UpdateAssignmentResponseSchema,
  UpdateSchoolSettingsRequestSchema,
  UpdateSchoolSettingsResponseSchema,
  UpdateStudyRoomRequestSchema,
  UpdateStudyRoomResponseSchema,
  UpdateTermRequestSchema,
  UpdateTermResponseSchema,
  Weekday,
  WeekPattern,
} from "../../../../../packages/api/src/gen/tokuly/school/v1/school_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { getSchoolRuntimeSnapshotForTests, schoolHandlers } from "../features/school.ts";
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
  token = "tok_school_test",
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
      refreshToken: "ref_school_test",
      sessionId: "sess_school_1",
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

describe("school data handlers", () => {
  beforeEach(() => {
    resetAuthGenForTests();
    runForget();
  });

  it("exports uniquely prefixed schoolHandlers", () => {
    const keys = Object.keys(schoolHandlers).sort();
    expect(keys.every((k) => k.startsWith("school"))).toBe(true);
    expect(keys).toEqual([
      "schoolCheerFriend",
      "schoolCloseRoom",
      "schoolControlRoomTimer",
      "schoolControlStudyTimer",
      "schoolCreateAssignment",
      "schoolCreateDefaultTerm",
      "schoolCreateExam",
      "schoolCreateRoom",
      "schoolCreateSubject",
      "schoolDeleteAssignment",
      "schoolDeleteExam",
      "schoolDeleteStudySession",
      "schoolDeleteSubject",
      "schoolDeleteTimetablePeriod",
      "schoolHeartbeat",
      "schoolJoinOrLeaveCommunity",
      "schoolJoinRoom",
      "schoolLeaveRoom",
      "schoolLoadCampus",
      "schoolLoadHome",
      "schoolLoadRoomDetail",
      "schoolLoadStudy",
      "schoolLoadTimetable",
      "schoolLogStudySession",
      "schoolPutExamSubject",
      "schoolPutTimetablePeriod",
      "schoolSendRoomReaction",
      "schoolSetExamResult",
      "schoolSetRoomSubject",
      "schoolStartStudyTimer",
      "schoolToggleAssignment",
      "schoolUpdateMySchool",
      "schoolUpdateRoom",
      "schoolUpdateSettings",
      "schoolUpdateTermSettings",
    ]);
  });

  it("loads school home, manages timetable/study/assignments/exams/campus/rooms, and resets on forget", async () => {
    const calls: string[] = [];
    const tsMorning = create(TimestampSchema, { seconds: 1796083200n, nanos: 0 }); // 2026-12-01 00:00 UTC = 09:00 JST
    const tsDue = create(TimestampSchema, { seconds: 1796169540n, nanos: 0 }); // 2026-12-01 23:59 UTC

    let schoolName = "桜ヶ丘高校";
    let termDeletedEntry = false;
    let assignmentDone = false;
    let roomClosed = false;
    let joinedRoom = true;
    let roomTimerState = TimerState.IDLE;

    const mathSubject = {
      id: "subj_math",
      name: "数学Ⅱ",
      shortName: "数Ⅱ",
      color: "#633ee8",
      emoji: "📐",
      teacher: "佐藤先生",
      room: "2-A",
      archived: false,
    };

    const sampleTerm = {
      id: "term_1",
      ownerId: "u_me",
      name: "2026年度 後期",
      startDate: "2026-10-01",
      endDate: "2027-03-31",
      current: true,
      layout: {
        preset: LayoutPreset.HIGH_SCHOOL_6,
        periods: [
          { number: 1, startMinute: 530, endMinute: 580, label: "1限" },
          { number: 2, startMinute: 590, endMinute: 640, label: "2限" },
        ],
        weekdays: [
          Weekday.MONDAY,
          Weekday.TUESDAY,
          Weekday.WEDNESDAY,
          Weekday.THURSDAY,
          Weekday.FRIDAY,
        ],
      },
      alternatingWeeks: false,
      weekADate: "",
      observePublicHolidays: true,
      audience: TimetableAudience.FRIENDS,
      sharedWith: [],
      entryCount: 1,
    };

    const sampleRoom = () => ({
      id: "room_1",
      title: "テスト前もくもく部屋",
      host: { id: "u_me", handle: "me", displayName: "Me" },
      audience: RoomAudience.FRIENDS,
      timer: {
        mode: StudyMode.POMODORO,
        pomodoro: { workMinutes: 25, breakMinutes: 5, longBreakMinutes: 15, rounds: 4 },
        state: roomTimerState,
        phase: TimerPhase.WORK,
        round: 1,
        phaseRemainingSeconds: 1500,
        elapsedSeconds: 0,
        serverTime: tsMorning,
      },
      memberCount: 2,
      memberCap: 10,
      members: [
        {
          user: { id: "u_me", handle: "me", displayName: "Me" },
          subject: { name: "数学Ⅱ", emoji: "📐", color: "#633ee8" },
          joinedAt: tsMorning,
          studiedSeconds: 600,
          host: true,
        },
        {
          user: { id: "u_alice", handle: "alice", displayName: "Alice" },
          subject: { name: "英語", emoji: "📘", color: "#4fc3ff" },
          joinedAt: tsMorning,
          studiedSeconds: 300,
          host: false,
        },
        {
          user: { id: "u_bot", handle: "botuser", displayName: "StudyBot", bot: true },
          subject: { name: "物理", emoji: "🧪", color: "#3ddc97" },
          joinedAt: tsMorning,
          studiedSeconds: 120,
          host: false,
        },
      ],
      joined: joinedRoom,
      hostPresent: true,
      invited: false,
      invitees: [],
      topic: "study:room_1",
      createdAt: tsMorning,
      closedAt: roomClosed ? tsDue : undefined,
    });

    const publicStrangerRoom = {
      id: "room_pub",
      title: "誰でも歓迎自習室",
      host: { id: "u_stranger", handle: "stranger", displayName: "Stranger" },
      audience: RoomAudience.PUBLIC,
      timer: {
        mode: StudyMode.STOPWATCH,
        state: TimerState.RUNNING,
        phase: TimerPhase.WORK,
        round: 1,
        elapsedSeconds: 900,
        phaseRemainingSeconds: 0,
        serverTime: tsMorning,
      },
      memberCount: 5,
      memberCap: 20,
      members: [
        {
          user: { id: "u_stranger", handle: "stranger", displayName: "Stranger" },
          subject: { name: "世界史", emoji: "🌏", color: "#ffa94d" },
          studiedSeconds: 900,
          host: true,
        },
      ],
      joined: false,
      hostPresent: true,
      invited: false,
      invitees: [],
      topic: "study:room_pub",
      createdAt: tsMorning,
    };

    const server = Bun.serve({
      port: 0,
      async fetch(req) {
        const path = new URL(req.url).pathname;
        calls.push(path);
        const body = new Uint8Array(await req.arrayBuffer());

        const ok = <T extends object>(schema: Parameters<typeof toBinary>[0], data: T) =>
          new Response(toBinary(schema as never, create(schema as never, data as never)), {
            status: 200,
            headers: { "content-type": "application/proto" },
          });

        switch (path) {
          case "/tokuly.identity.v1.AccountService/GetMe":
            return ok(GetMeResponseSchema, {
              me: {
                user: { id: "u_me", handle: "me", displayName: "Me" },
                schoolName,
                timeZone: "Asia/Tokyo",
              },
            });
          case "/tokuly.identity.v1.AccountService/UpdateProfile": {
            const p = fromBinary(UpdateProfileRequestSchema, body);
            if (p.schoolName !== undefined) schoolName = p.schoolName;
            return ok(UpdateProfileResponseSchema, {
              me: { user: { id: "u_me", handle: "me", displayName: "Me" }, schoolName },
            });
          }
          case "/tokuly.community.v1.CommunityDiscoveryService/ListSchoolCommunities":
            return ok(ListSchoolCommunitiesResponseSchema, {
              schoolName,
              communities: [
                {
                  id: "comm_1",
                  handle: "sakura-hs",
                  name: "桜ヶ丘高校掲示板",
                  description: "校内連絡や質問コーナー",
                  category: CommunityCategory.SCHOOL,
                  visibility: CommunityVisibility.PUBLIC,
                  schoolName,
                  memberCount: 42,
                  viewer: { status: MembershipStatus.MEMBER },
                },
              ],
            });
          case "/tokuly.community.v1.CommunityDiscoveryService/ListDirectory": {
            fromBinary(ListDirectoryRequestSchema, body);
            return ok(ListDirectoryResponseSchema, {
              communities: [
                {
                  id: "comm_club_1",
                  handle: "sakura-music",
                  name: "桜ヶ丘 軽音部",
                  description: "放課後練習の予定",
                  category: CommunityCategory.CLUB,
                  visibility: CommunityVisibility.PUBLIC,
                  schoolName: "桜ヶ丘高校",
                  memberCount: 18,
                  viewer: { status: MembershipStatus.UNSPECIFIED },
                },
                {
                  id: "comm_adult",
                  handle: "nsfw-group",
                  name: "R18アダルトコミュニティ",
                  description: "成人向け",
                  tags: ["r18"],
                  category: CommunityCategory.SCHOOL,
                  visibility: CommunityVisibility.PUBLIC,
                  schoolName: "テスト校",
                  memberCount: 3,
                },
              ],
            });
          }
          case "/tokuly.community.v1.CommunityService/JoinCommunity": {
            fromBinary(JoinCommunityRequestSchema, body);
            return ok(JoinCommunityResponseSchema, { status: MembershipStatus.MEMBER });
          }
          case "/tokuly.community.v1.CommunityService/LeaveCommunity": {
            fromBinary(LeaveCommunityRequestSchema, body);
            return ok(LeaveCommunityResponseSchema, {});
          }
          case "/tokuly.school.v1.SchoolService/GetSchoolSettings":
            return ok(GetSchoolSettingsResponseSchema, {
              settings: {
                classSoonMinutes: 15,
                studyVisibility: StudyVisibility.FRIENDS,
                shareStudyActivity: true,
                joinRanking: true,
                cheerNotifications: true,
                dailyGoalMinutes: 60,
                assignmentReminders: true,
              },
            });
          case "/tokuly.school.v1.SchoolService/UpdateSchoolSettings": {
            const p = fromBinary(UpdateSchoolSettingsRequestSchema, body);
            return ok(UpdateSchoolSettingsResponseSchema, {
              settings: {
                classSoonMinutes: p.classSoonMinutes ?? 15,
                studyVisibility: p.studyVisibility ?? StudyVisibility.FRIENDS,
                shareStudyActivity: p.shareStudyActivity ?? true,
                joinRanking: p.joinRanking ?? false,
                dailyGoalMinutes: p.dailyGoalMinutes ?? 60,
                assignmentReminders: p.assignmentReminders ?? true,
              },
            });
          }
          case "/tokuly.school.v1.TimetableService/GetNow":
            return ok(GetNowResponseSchema, {
              now: {
                current: {
                  date: "2026-12-01",
                  period: 1,
                  startMinute: 530,
                  endMinute: 580,
                  status: ClassStatus.SCHEDULED,
                  subject: mathSubject,
                  teacher: "佐藤先生",
                  room: "2-A",
                  entryId: "entry_1",
                },
                serverTime: tsMorning,
              },
            });
          case "/tokuly.school.v1.TimetableService/GetDay": {
            const p = fromBinary(GetDayRequestSchema, body);
            return ok(GetDayResponseSchema, {
              day: {
                date: p.date || "2026-12-01",
                weekday: Weekday.TUESDAY,
                kind: DayKind.SCHOOL_DAY,
                termId: "term_1",
                termName: "2026年度 後期",
                classes: [
                  {
                    date: p.date || "2026-12-01",
                    period: 1,
                    startMinute: 530,
                    endMinute: 580,
                    status: ClassStatus.SCHEDULED,
                    subject: mathSubject,
                    teacher: "佐藤先生",
                    room: "2-A",
                    entryId: "entry_1",
                  },
                ],
                periods: sampleTerm.layout.periods,
              },
            });
          }
          case "/tokuly.school.v1.TimetableService/ListTerms":
            return ok(ListTermsResponseSchema, { terms: [sampleTerm] });
          case "/tokuly.school.v1.TimetableService/GetTerm": {
            fromBinary(GetTermRequestSchema, body);
            return ok(GetTermResponseSchema, {
              term: sampleTerm,
              entries: termDeletedEntry
                ? []
                : [
                    {
                      id: "entry_1",
                      termId: "term_1",
                      weekday: Weekday.MONDAY,
                      period: 1,
                      weekPattern: WeekPattern.EVERY,
                      subject: mathSubject,
                      teacher: "佐藤先生",
                      room: "2-A",
                      color: "#633ee8",
                      memo: "問題集持参",
                    },
                  ],
              changes: [],
              dayOverrides: [],
            });
          }
          case "/tokuly.school.v1.TimetableService/CreateTerm": {
            const p = fromBinary(CreateTermRequestSchema, body);
            return ok(CreateTermResponseSchema, {
              term: { ...sampleTerm, id: "term_new", name: p.name },
            });
          }
          case "/tokuly.school.v1.TimetableService/UpdateTerm": {
            const p = fromBinary(UpdateTermRequestSchema, body);
            return ok(UpdateTermResponseSchema, {
              term: { ...sampleTerm, id: p.termId, name: p.name ?? sampleTerm.name },
              removedEntryCount: 0,
            });
          }
          case "/tokuly.school.v1.TimetableService/ListSubjects":
            return ok(ListSubjectsResponseSchema, { subjects: [mathSubject] });
          case "/tokuly.school.v1.TimetableService/CreateSubject": {
            const p = fromBinary(CreateSubjectRequestSchema, body);
            return ok(CreateSubjectResponseSchema, {
              subject: { ...mathSubject, id: "subj_new", name: p.name, emoji: p.emoji || "📘" },
            });
          }
          case "/tokuly.school.v1.TimetableService/DeleteSubject": {
            fromBinary(DeleteSubjectRequestSchema, body);
            return ok(DeleteSubjectResponseSchema, { archived: true, removedEntryCount: 0 });
          }
          case "/tokuly.school.v1.TimetableService/ListLayoutPresets":
            return ok(ListLayoutPresetsResponseSchema, {
              presets: [
                {
                  preset: LayoutPreset.HIGH_SCHOOL_6,
                  name: { ja: "高校 6限", en: "HS 6" },
                  description: { ja: "50分×6コマ", en: "" },
                  layout: sampleTerm.layout,
                },
              ],
            });
          case "/tokuly.school.v1.TimetableService/PutTimetableEntries": {
            const p = fromBinary(PutTimetableEntriesRequestSchema, body);
            return ok(PutTimetableEntriesResponseSchema, {
              entries: [
                {
                  id: "entry_new",
                  termId: p.termId,
                  weekday: p.entries[0]?.weekday ?? Weekday.MONDAY,
                  period: p.entries[0]?.period ?? 1,
                  weekPattern: p.entries[0]?.weekPattern ?? WeekPattern.EVERY,
                  subject: mathSubject,
                  teacher: p.entries[0]?.teacher ?? "",
                  room: p.entries[0]?.room ?? "",
                  memo: p.entries[0]?.memo ?? "",
                },
              ],
              replacedEntryIds: [],
            });
          }
          case "/tokuly.school.v1.TimetableService/DeleteTimetableEntries": {
            fromBinary(DeleteTimetableEntriesRequestSchema, body);
            termDeletedEntry = true;
            return ok(DeleteTimetableEntriesResponseSchema, { deletedCount: 1 });
          }
          case "/tokuly.school.v1.TimetableService/ListFriendTimetables":
            return ok(ListFriendTimetablesResponseSchema, {
              timetables: [
                {
                  user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  term: { ...sampleTerm, id: "term_alice", name: "Aliceの後期" },
                  now: {
                    current: {
                      date: "2026-12-01",
                      period: 1,
                      startMinute: 530,
                      endMinute: 580,
                      subject: mathSubject,
                    },
                  },
                },
                {
                  user: { id: "u_bot", handle: "helperbot", displayName: "HelperBot", bot: true },
                  term: sampleTerm,
                },
              ],
            });
          case "/tokuly.school.v1.StudyService/GetStudyProgress":
            return ok(GetStudyProgressResponseSchema, {
              progress: {
                date: "2026-12-01",
                todaySeconds: 2700,
                goalMinutes: 60,
                goalReached: false,
                streakDays: 5,
                longestStreakDays: 12,
                weekSeconds: 9600,
                totalSeconds: 86400n,
              },
            });
          case "/tokuly.school.v1.StudyService/GetCurrentStudySession":
            return ok(GetCurrentStudySessionResponseSchema, {});
          case "/tokuly.school.v1.StudyService/ListStudySessions":
            return ok(ListStudySessionsResponseSchema, {
              sessions: [
                {
                  id: "sess_1",
                  state: SessionState.ENDED,
                  source: SessionSource.TIMER,
                  subject: mathSubject,
                  memo: "チャート式 p.20-35",
                  startedAt: tsMorning,
                  endedAt: tsDue,
                  studiedSeconds: 2700,
                  cheerCount: 2,
                },
              ],
            });
          case "/tokuly.school.v1.StudyService/GetStudySummary":
            return ok(GetStudySummaryResponseSchema, {
              startDate: "2026-11-30",
              endDate: "2026-12-06",
              totalSeconds: 9600,
              previousTotalSeconds: 7200,
              days: [],
              subjects: [],
            });
          case "/tokuly.school.v1.StudyService/ListStudyingFriends":
            return ok(ListStudyingFriendsResponseSchema, {
              friends: [
                {
                  user: { id: "u_alice", handle: "alice", displayName: "Alice" },
                  sessionId: "sess_alice",
                  state: SessionState.RUNNING,
                  subject: { name: "英語", emoji: "📘", color: "#4fc3ff" },
                  studiedSeconds: 1800,
                  phase: TimerPhase.WORK,
                },
              ],
            });
          case "/tokuly.school.v1.StudyService/StartStudySession": {
            const p = fromBinary(StartStudySessionRequestSchema, body);
            return ok(StartStudySessionResponseSchema, {
              session: {
                id: "sess_active",
                state: SessionState.RUNNING,
                source: SessionSource.TIMER,
                subject: mathSubject,
                memo: p.memo,
                studiedSeconds: 0,
                timer: {
                  mode: p.mode,
                  state: TimerState.RUNNING,
                  phase: TimerPhase.WORK,
                  round: 1,
                },
              },
              heartbeatIntervalSeconds: 30,
              idleTimeoutSeconds: 180,
            });
          }
          case "/tokuly.school.v1.StudyService/PauseStudySession":
            return ok(PauseStudySessionResponseSchema, {});
          case "/tokuly.school.v1.StudyService/ResumeStudySession":
            return ok(ResumeStudySessionResponseSchema, {});
          case "/tokuly.school.v1.StudyService/SkipStudyPhase":
            return ok(SkipStudyPhaseResponseSchema, {});
          case "/tokuly.school.v1.StudyService/StopStudySession":
            return ok(StopStudySessionResponseSchema, {
              session: { id: "sess_active", state: SessionState.ENDED, studiedSeconds: 1200 },
            });
          case "/tokuly.school.v1.StudyService/LogStudySession": {
            const p = fromBinary(LogStudySessionRequestSchema, body);
            return ok(LogStudySessionResponseSchema, {
              session: {
                id: "sess_manual",
                state: SessionState.ENDED,
                source: SessionSource.MANUAL,
                memo: p.memo,
                studiedSeconds: 3600,
              },
            });
          }
          case "/tokuly.school.v1.StudyService/DeleteStudySession": {
            fromBinary(DeleteStudySessionRequestSchema, body);
            return ok(DeleteStudySessionResponseSchema, {});
          }
          case "/tokuly.school.v1.StudyService/HeartbeatStudySession":
            return ok(HeartbeatStudySessionResponseSchema, {
              session: { id: "sess_room_me", state: SessionState.RUNNING, studiedSeconds: 900 },
              heartbeatIntervalSeconds: 30,
            });
          case "/tokuly.school.v1.StudyService/CheerStudy": {
            const p = fromBinary(CheerStudyRequestSchema, body);
            return ok(CheerStudyResponseSchema, {
              cheer: { id: "cheer_1", sessionId: p.userId },
            });
          }
          case "/tokuly.school.v1.AssignmentService/ListAssignments": {
            const p = fromBinary(ListAssignmentsRequestSchema, body);
            expect(p.filter).toBeGreaterThanOrEqual(AssignmentFilter.UNSPECIFIED);
            return ok(ListAssignmentsResponseSchema, {
              assignments: [
                {
                  id: "assign_1",
                  title: "数学ワーク p.30〜35",
                  subject: mathSubject,
                  dueAt: tsDue,
                  done: assignmentDone,
                  memo: "提出は火曜朝",
                  urgency: assignmentDone ? AssignmentUrgency.DONE : AssignmentUrgency.TODAY,
                  remind: true,
                },
              ],
              openCount: assignmentDone ? 0 : 1,
              overdueCount: 0,
            });
          }
          case "/tokuly.school.v1.AssignmentService/CreateAssignment": {
            const p = fromBinary(CreateAssignmentRequestSchema, body);
            return ok(CreateAssignmentResponseSchema, {
              assignment: {
                id: "assign_new",
                title: p.title,
                dueAt: p.dueAt,
                done: false,
                memo: p.memo,
                urgency: AssignmentUrgency.TOMORROW,
                remind: p.remind ?? true,
              },
            });
          }
          case "/tokuly.school.v1.AssignmentService/UpdateAssignment": {
            const p = fromBinary(UpdateAssignmentRequestSchema, body);
            assignmentDone = Boolean(p.done);
            return ok(UpdateAssignmentResponseSchema, {
              assignment: {
                id: p.assignmentId,
                title: "数学ワーク p.30〜35",
                done: assignmentDone,
              },
            });
          }
          case "/tokuly.school.v1.AssignmentService/DeleteAssignment": {
            fromBinary(DeleteAssignmentRequestSchema, body);
            return ok(DeleteAssignmentResponseSchema, {});
          }
          case "/tokuly.school.v1.ExamService/ListExams":
            return ok(ListExamsResponseSchema, {
              exams: [
                {
                  id: "exam_1",
                  name: "2学期 期末テスト",
                  startDate: "2026-12-10",
                  endDate: "2026-12-14",
                  status: ExamStatus.UPCOMING,
                  daysUntilStart: 9,
                  daysLeft: 13,
                  showOnProfile: true,
                  memo: "平均80点以上を目指す",
                  subjects: [
                    {
                      id: "es_1",
                      examId: "exam_1",
                      subject: mathSubject,
                      date: "2026-12-10",
                      period: 1,
                      scope: "教科書 p.80〜132",
                    },
                  ],
                },
              ],
            });
          case "/tokuly.school.v1.ExamService/CreateExam": {
            const p = fromBinary(CreateExamRequestSchema, body);
            return ok(CreateExamResponseSchema, {
              exam: {
                id: "exam_new",
                name: p.name,
                startDate: p.startDate,
                endDate: p.endDate,
                status: ExamStatus.UPCOMING,
                daysUntilStart: 5,
                daysLeft: 7,
                showOnProfile: p.showOnProfile,
                memo: p.memo,
                subjects: [],
              },
            });
          }
          case "/tokuly.school.v1.ExamService/DeleteExam": {
            fromBinary(DeleteExamRequestSchema, body);
            return ok(DeleteExamResponseSchema, {});
          }
          case "/tokuly.school.v1.ExamService/PutExamSubject": {
            const p = fromBinary(PutExamSubjectRequestSchema, body);
            return ok(PutExamSubjectResponseSchema, {
              examSubject: {
                id: "es_new",
                examId: p.examId,
                subject: mathSubject,
                date: p.date,
                period: p.period,
                scope: p.scope,
              },
            });
          }
          case "/tokuly.school.v1.ExamService/SetExamResult": {
            const p = fromBinary(SetExamResultRequestSchema, body);
            return ok(SetExamResultResponseSchema, {
              examSubject: {
                id: p.examSubjectId,
                examId: "exam_1",
                subject: mathSubject,
                result: p.result,
              },
            });
          }
          case "/tokuly.school.v1.StudyRoomService/ListStudyRooms": {
            const p = fromBinary(ListStudyRoomsRequestSchema, body);
            if (p.scope === RoomScope.MINE) {
              return ok(ListStudyRoomsResponseSchema, { rooms: roomClosed ? [] : [sampleRoom()] });
            }
            if (p.scope === RoomScope.PUBLIC) {
              return ok(ListStudyRoomsResponseSchema, { rooms: [publicStrangerRoom] });
            }
            return ok(ListStudyRoomsResponseSchema, { rooms: [sampleRoom()] });
          }
          case "/tokuly.school.v1.StudyRoomService/CreateStudyRoom": {
            const p = fromBinary(CreateStudyRoomRequestSchema, body);
            return ok(CreateStudyRoomResponseSchema, {
              room: {
                ...sampleRoom(),
                id: "room_created",
                title: p.title,
                audience: p.audience,
              },
              heartbeatIntervalSeconds: 30,
            });
          }
          case "/tokuly.school.v1.StudyRoomService/GetStudyRoom": {
            const p = fromBinary(GetStudyRoomRequestSchema, body);
            if (p.roomId === "room_pub") {
              return ok(GetStudyRoomResponseSchema, { room: publicStrangerRoom });
            }
            return ok(GetStudyRoomResponseSchema, { room: sampleRoom() });
          }
          case "/tokuly.school.v1.StudyRoomService/JoinStudyRoom": {
            const p = fromBinary(JoinStudyRoomRequestSchema, body);
            joinedRoom = true;
            return ok(JoinStudyRoomResponseSchema, { room: { ...sampleRoom(), id: p.roomId } });
          }
          case "/tokuly.school.v1.StudyRoomService/LeaveStudyRoom": {
            joinedRoom = false;
            return ok(LeaveStudyRoomResponseSchema, {
              session: { id: "sess_room_me", state: SessionState.ENDED, studiedSeconds: 1800 },
            });
          }
          case "/tokuly.school.v1.StudyRoomService/SetStudyRoomSubject": {
            fromBinary(SetStudyRoomSubjectRequestSchema, body);
            return ok(SetStudyRoomSubjectResponseSchema, {
              session: { id: "sess_room_me", subject: mathSubject },
            });
          }
          case "/tokuly.school.v1.StudyRoomService/ControlStudyRoomTimer": {
            const p = fromBinary(ControlStudyRoomTimerRequestSchema, body);
            roomTimerState =
              p.action === TimerAction.PAUSE
                ? TimerState.PAUSED
                : p.action === TimerAction.RESET
                  ? TimerState.IDLE
                  : TimerState.RUNNING;
            return ok(ControlStudyRoomTimerResponseSchema, {
              timer: { mode: StudyMode.POMODORO, state: roomTimerState, phase: TimerPhase.WORK },
            });
          }
          case "/tokuly.school.v1.StudyRoomService/SendStudyRoomReaction": {
            const p = fromBinary(SendStudyRoomReactionRequestSchema, body);
            expect(p.reaction).toBeGreaterThanOrEqual(RoomReaction.CHEER);
            return ok(SendStudyRoomReactionResponseSchema, {});
          }
          case "/tokuly.school.v1.StudyRoomService/UpdateStudyRoom": {
            const p = fromBinary(UpdateStudyRoomRequestSchema, body);
            return ok(UpdateStudyRoomResponseSchema, {
              room: { ...sampleRoom(), id: p.roomId, title: p.title ?? "テスト前もくもく部屋" },
            });
          }
          case "/tokuly.school.v1.StudyRoomService/CloseStudyRoom": {
            fromBinary(CloseStudyRoomRequestSchema, body);
            roomClosed = true;
            return ok(CloseStudyRoomResponseSchema, {});
          }
          default:
            return connectErrorResponse(404, "unimplemented", `Unknown path: ${path}`);
        }
      },
    });

    try {
      const store = createAuthedStore(server.url.toString());

      // 1. Home summary
      const home = await schoolHandlers.schoolLoadHome([1, false], store);
      assertJsonSafeFlatValue(home);
      expect(home.error).toBe("");
      expect(home.schoolName).toBe("桜ヶ丘高校");
      expect(home.schoolCommunitiesCount).toBe(1);
      expect(home.todayClasses.length).toBe(1);
      expect(home.dueAssignments.length).toBe(1);
      expect(home.upcomingExams[0]?.countdownLabel).toBe("あと9日");
      expect(home.liveRooms.length).toBe(1);
      expect(home.studyingFriends[0]?.displayName).toBe("Alice");
      expect(home.todayStudiedLabel).toBe("45分");

      // 2. Timetable load / create term / update / add & delete period / create & delete subject
      const tt = await schoolHandlers.schoolLoadTimetable([1, "", 1, false], store);
      assertJsonSafeFlatValue(tt);
      expect(tt.hasTerm).toBe(true);
      expect(tt.dayEntries.length).toBe(1);
      expect(tt.periods.length).toBe(2);

      const newTerm = await schoolHandlers.schoolCreateDefaultTerm(
        ["2027年度 前期", "2027-04-01", "2027-09-30", "high_school_6", false, true],
        store,
      );
      expect(newTerm.ok).toBe(true);
      expect(newTerm.itemId).toBe("term_new");

      const updTerm = await schoolHandlers.schoolUpdateTermSettings(
        ["term_1", "後期改", "friends", true, false],
        store,
      );
      expect(updTerm.ok).toBe(true);

      const createdSubj = await schoolHandlers.schoolCreateSubject(
        ["物理基礎", "物基", "#3ddc97", "🧪", "田中先生", "理科室"],
        store,
      );
      expect(createdSubj.ok).toBe(true);

      const putPeriod = await schoolHandlers.schoolPutTimetablePeriod(
        ["term_1", 2, "2", "every", "subj_math", "佐藤先生", "2-B", "予習"],
        store,
      );
      expect(putPeriod.ok).toBe(true);
      expect(putPeriod.itemId).toBe("entry_new");

      const delPeriod = await schoolHandlers.schoolDeleteTimetablePeriod(
        ["term_1", "entry_1"],
        store,
      );
      expect(delPeriod.ok).toBe(true);

      const ttAfterDel = await schoolHandlers.schoolLoadTimetable([1, "term_1", 1, false], store);
      expect(ttAfterDel.dayEntries.length).toBe(0);

      const delSubj = await schoolHandlers.schoolDeleteSubject(["subj_new"], store);
      expect(delSubj.ok).toBe(true);
      expect(delSubj.message).toContain("非表示");

      // 3. Study logs, timer, assignments, exams
      const study = await schoolHandlers.schoolLoadStudy([1, "open", "week", false], store);
      assertJsonSafeFlatValue(study);
      expect(study.totalStudiedLabel).toBe("24時間");
      expect(study.sessions.length).toBe(1);
      expect(study.assignments.length).toBe(1);
      expect(study.exams.length).toBe(1);

      expect(
        (await schoolHandlers.schoolStartStudyTimer(["pomodoro", "subj_math", "演習"], store)).ok,
      ).toBe(true);
      expect((await schoolHandlers.schoolControlStudyTimer(["pause", ""], store)).ok).toBe(true);
      expect((await schoolHandlers.schoolControlStudyTimer(["resume", ""], store)).ok).toBe(true);
      expect((await schoolHandlers.schoolControlStudyTimer(["skip", ""], store)).ok).toBe(true);
      expect((await schoolHandlers.schoolControlStudyTimer(["stop", "完了"], store)).ok).toBe(true);

      const loggedExplicit = await schoolHandlers.schoolLogStudySession(
        ["2026-12-01", "19:00", "20:00", "subj_math", "復習", 1796169600000],
        store,
      );
      expect(loggedExplicit.ok).toBe(true);

      const loggedQuick = await schoolHandlers.schoolLogStudySession(
        ["", "", "30", "subj_math", "テスト対策", 1796169600000],
        store,
      );
      expect(loggedQuick.ok).toBe(true);
      expect((await schoolHandlers.schoolDeleteStudySession(["sess_1"], store)).ok).toBe(true);
      expect((await schoolHandlers.schoolCheerFriend(["u_alice"], store)).ok).toBe(true);

      const createdAssign = await schoolHandlers.schoolCreateAssignment(
        ["英語レポート", "subj_math", "2026-12-05", "18:00", "A4 2枚", true, 1796083200000],
        store,
      );
      expect(createdAssign.ok).toBe(true);
      expect((await schoolHandlers.schoolToggleAssignment(["assign_1", true], store)).ok).toBe(
        true,
      );
      expect((await schoolHandlers.schoolDeleteAssignment(["assign_1"], store)).ok).toBe(true);

      const createdExam = await schoolHandlers.schoolCreateExam(
        ["学年末テスト", "2027-02-20", "2027-02-24", true, "全範囲", false],
        store,
      );
      expect(createdExam.ok).toBe(true);
      expect(
        (
          await schoolHandlers.schoolPutExamSubject(
            ["exam_1", "", "subj_math", "2026-12-10", "2", "p.1〜50"],
            store,
          )
        ).ok,
      ).toBe(true);
      expect(
        (
          await schoolHandlers.schoolSetExamResult(
            ["es_1", "88", "100", "71.5", "12", "ケアレスミス注意"],
            store,
          )
        ).ok,
      ).toBe(true);
      expect((await schoolHandlers.schoolDeleteExam(["exam_1"], store)).ok).toBe(true);

      // 4. Campus search / school update / communities / settings / rooms
      const campusAdult = await schoolHandlers.schoolLoadCampus([1, "桜ヶ丘", false], store);
      assertJsonSafeFlatValue(campusAdult);
      expect(campusAdult.mySchoolName).toBe("桜ヶ丘高校");
      expect(campusAdult.publicRooms.length).toBe(1);
      expect(campusAdult.searchCommunities.some((c) => c.id === "comm_adult")).toBe(true);

      // Minor safety checks on campus, createRoom, roomDetail, joinRoom, schoolUpdateMySchool, createExam
      const campusMinor = await schoolHandlers.schoolLoadCampus([1, "桜ヶ丘", true], store);
      assertJsonSafeFlatValue(campusMinor);
      expect(campusMinor.minorPublicHidden).toBe(true);
      expect(campusMinor.publicRooms.length).toBe(0);
      expect(campusMinor.searchCommunities.some((c) => c.id === "comm_adult")).toBe(false);
      expect(campusMinor.classmates[0]?.handle).toBe("");

      const minorCreatePubRoom = await schoolHandlers.schoolCreateRoom(
        ["テスト勉強", "public", "pomodoro", "10", "subj_math", true],
        store,
      );
      expect(minorCreatePubRoom.ok).toBe(true);
      expect(minorCreatePubRoom.message).toContain("未成年保護");
      expect(minorCreatePubRoom.routePath).toBe("/school/rooms/room_created");

      const minorPubRoomDetail = await schoolHandlers.schoolLoadRoomDetail(
        [1, "room_pub", true],
        store,
      );
      expect(minorPubRoomDetail.found).toBe(true);
      expect(minorPubRoomDetail.minorBlocked).toBe(true);
      expect(minorPubRoomDetail.canJoin).toBe(false);

      const minorJoinPub = await schoolHandlers.schoolJoinRoom(
        ["room_pub", "subj_math", true],
        store,
      );
      expect(minorJoinPub.ok).toBe(false);
      expect(minorJoinPub.error).toContain("未成年保護");

      const minorSchoolLeak = await schoolHandlers.schoolUpdateMySchool(
        ["2年3組 15番 桜ヶ丘高校", true],
        store,
      );
      expect(minorSchoolLeak.ok).toBe(false);
      expect(minorSchoolLeak.error).toContain("未成年保護");

      const updSchool = await schoolHandlers.schoolUpdateMySchool(["渋谷第一高校", false], store);
      expect(updSchool.ok).toBe(true);
      const leaveSchool = await schoolHandlers.schoolUpdateMySchool(["", false], store);
      expect(leaveSchool.ok).toBe(true);
      expect(leaveSchool.message).toContain("解除");

      expect(
        (await schoolHandlers.schoolJoinOrLeaveCommunity(["comm_club_1", true], store)).ok,
      ).toBe(true);
      expect((await schoolHandlers.schoolJoinOrLeaveCommunity(["comm_1", false], store)).ok).toBe(
        true,
      );
      expect(
        (
          await schoolHandlers.schoolUpdateSettings(
            ["10", "nobody", true, false, true, "90", true],
            store,
          )
        ).ok,
      ).toBe(true);

      // 5. Room detail & lifecycle
      const roomDetail = await schoolHandlers.schoolLoadRoomDetail([1, "room_1", true], store);
      assertJsonSafeFlatValue(roomDetail);
      expect(roomDetail.found).toBe(true);
      // Minor filters out bot member & masks other member handle
      expect(roomDetail.members.some((m) => m.userId === "u_bot")).toBe(false);
      const alice = roomDetail.members.find((m) => m.userId === "u_alice");
      expect(alice?.handle).toBe("");

      expect((await schoolHandlers.schoolControlRoomTimer(["room_1", "start"], store)).ok).toBe(
        true,
      );
      expect((await schoolHandlers.schoolControlRoomTimer(["room_1", "pause"], store)).ok).toBe(
        true,
      );
      expect((await schoolHandlers.schoolControlRoomTimer(["room_1", "resume"], store)).ok).toBe(
        true,
      );
      expect((await schoolHandlers.schoolControlRoomTimer(["room_1", "skip"], store)).ok).toBe(
        true,
      );
      expect((await schoolHandlers.schoolControlRoomTimer(["room_1", "reset"], store)).ok).toBe(
        true,
      );
      expect((await schoolHandlers.schoolSetRoomSubject(["subj_math"], store)).ok).toBe(true);
      expect((await schoolHandlers.schoolSendRoomReaction(["fire", ""], store)).ok).toBe(true);
      expect((await schoolHandlers.schoolHeartbeat([], store)).ok).toBe(true);
      expect(
        (
          await schoolHandlers.schoolUpdateRoom(
            ["room_1", "集中ルーム", "public", "stopwatch", "15", true],
            store,
          )
        ).ok,
      ).toBe(true);
      expect((await schoolHandlers.schoolLeaveRoom([], store)).ok).toBe(true);
      expect((await schoolHandlers.schoolJoinRoom(["room_1", "subj_math", false], store)).ok).toBe(
        true,
      );
      const closeRes = await schoolHandlers.schoolCloseRoom(["room_1"], store);
      expect(closeRes.ok).toBe(true);
      expect(closeRes.routePath).toBe("/school/campus");

      // Snapshot before and after runForget()
      const snapBefore = getSchoolRuntimeSnapshotForTests();
      expect(snapBefore.accountId).toBe("u_me");
      expect(snapBefore.deletedAssignmentIds).toContain("assign_1");
      expect(snapBefore.closedRoomIds).toContain("room_1");

      runForget();
      const snapAfter = getSchoolRuntimeSnapshotForTests();
      expect(snapAfter).toEqual({
        accountId: "",
        activeTermId: "",
        cachedSubjects: 0,
        cachedRooms: 0,
        deletedAssignmentIds: [],
        deletedExamIds: [],
        deletedSessionIds: [],
        closedRoomIds: [],
      });
      expect(calls.length).toBeGreaterThan(20);
    } finally {
      server.stop(true);
    }
  });

  it("handles unauthenticated store, client validation, localized error codes, and offline faults cleanly", async () => {
    const anonStore = createMemoryStore();
    const anonHome = await schoolHandlers.schoolLoadHome([1, false], anonStore);
    expect(anonHome.error).toContain("ログイン");
    const anonMut = await schoolHandlers.schoolCreateAssignment(
      ["課題", "", "2026-12-10"],
      anonStore,
    );
    expect(anonMut.ok).toBe(false);
    expect(anonMut.error).toContain("ログイン");

    // AuthGen <= 0 short-circuits cleanly
    const idleHome = await schoolHandlers.schoolLoadHome([0, false], anonStore);
    assertJsonSafeFlatValue(idleHome);
    expect(idleHome.error).toBe("");

    const errServer = Bun.serve({
      port: 0,
      fetch() {
        return connectErrorResponse(409, "failed_precondition", "full", "ROOM_FULL");
      },
    });
    try {
      const store = createAuthedStore(errServer.url.toString());
      // Client validation checks
      expect(
        (await schoolHandlers.schoolCreateAssignment(["", "", "2026-12-10"], store)).error,
      ).toContain("1〜80文字");
      expect(
        (
          await schoolHandlers.schoolLogStudySession(
            ["2026-12-01", "20:00", "19:00", "", ""],
            store,
          )
        ).error,
      ).toContain("終了時刻");
      expect(
        (
          await schoolHandlers.schoolPutTimetablePeriod(
            ["term_1", 1, "99", "every", "subj_1"],
            store,
          )
        ).error,
      ).toContain("1〜12");
      expect(
        (
          await schoolHandlers.schoolCreateRoom(
            ["部屋", "friends", "pomodoro", "100", "", false],
            store,
          )
        ).error,
      ).toContain("2〜50人");

      // Localized Tokuly error code mapping
      const joinErr = await schoolHandlers.schoolJoinRoom(["room_x", "", false], store);
      expect(joinErr.ok).toBe(false);
      expect(joinErr.error).toBe("この部屋は満員です。");

      const homeErr = await schoolHandlers.schoolLoadHome([1, false], store);
      expect(homeErr.error).toBe("この部屋は満員です。");
    } finally {
      errServer.stop(true);
    }

    // Offline server error
    const deadStore = createAuthedStore("http://127.0.0.1:1");
    const offlineCampus = await schoolHandlers.schoolLoadCampus([1, "", false], deadStore);
    assertJsonSafeFlatValue(offlineCampus);
    expect(offlineCampus.error.length).toBeGreaterThan(0);
  });

  it("rethrows Exact bake errors instead of swallowing them", async () => {
    const bakeStore: Store = {
      get: () => {
        throw { code: "bake", message: "bake-signal" };
      },
      set: () => {},
      forget: () => {},
      has: () => false,
      locked: () => false,
      unlock: async () => null,
      protect: async () => {},
      unprotect: async () => {},
      keepKey: async () => {},
      key: async () => null,
    };

    await expect(schoolHandlers.schoolLoadHome([1, false], bakeStore)).rejects.toMatchObject({
      code: "bake",
    });
  });
});
