import type { Store } from "../../../app.contract.d.ts";
import type { LocalizedText, UserSummary } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  type Community,
  CommunityCategory,
  CommunityDiscoveryService,
  CommunityService,
  CommunityVisibility,
  DirectorySort,
  MembershipStatus,
} from "../../../gen/tokuly/community/v1/community_pb.ts";
import { AccountService } from "../../../gen/tokuly/identity/v1/identity_pb.ts";
import {
  type Assignment,
  AssignmentFilter,
  AssignmentService,
  AssignmentUrgency,
  ClassStatus,
  DayKind,
  type Exam,
  ExamService,
  ExamStatus,
  type ExamSubject,
  LayoutPreset,
  type LayoutPresetInfo,
  type Period,
  RoomAudience,
  type RoomMember,
  RoomReaction,
  RoomScope,
  type ScheduledClass,
  SchoolService,
  type SchoolSettings,
  SessionSource,
  SessionState,
  StatsPeriod,
  type StudyingFriend,
  StudyMode,
  type StudyProgress,
  type StudyRoom,
  StudyRoomService,
  StudyService,
  type StudySession,
  StudyVisibility,
  type Subject,
  type Term,
  TimerAction,
  TimerPhase,
  type TimerSnapshot,
  TimerState,
  TimetableAudience,
  type TimetableEntry,
  TimetableService,
  Weekday,
  WeekPattern,
} from "../../../gen/tokuly/school/v1/school_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

const DEFAULT_TIME_ZONE = "Asia/Tokyo";
const MAX_SCHOOL_NAME_LEN = 40;
const MAX_ASSIGNMENT_TITLE_LEN = 80;
const MAX_EXAM_NAME_LEN = 40;
const MAX_ROOM_TITLE_LEN = 40;
const MAX_SUBJECT_NAME_LEN = 40;
const MAX_TEXT_MEMO_LEN = 200;

export interface SchoolSettingsData {
  classSoonMinutes: number;
  studyVisibility: string;
  studyVisibilityLabel: string;
  shareStudyActivity: boolean;
  joinRanking: boolean;
  cheerNotifications: boolean;
  dailyGoalMinutes: number;
  pomodoroWorkMinutes: number;
  pomodoroBreakMinutes: number;
  pomodoroLongBreakMinutes: number;
  pomodoroRounds: number;
  assignmentReminders: boolean;
}

export interface SchoolSubjectItem {
  id: string;
  name: string;
  shortName: string;
  color: string;
  emoji: string;
  teacher: string;
  room: string;
  archived: boolean;
}

export interface SchoolScheduledClassItem {
  key: string;
  date: string;
  period: number;
  periodLabel: string;
  timeRange: string;
  startMinute: number;
  endMinute: number;
  status: string;
  statusLabel: string;
  takesPlace: boolean;
  subjectId: string;
  subjectName: string;
  subjectEmoji: string;
  teacher: string;
  room: string;
  color: string;
  memo: string;
  entryId: string;
  changeId: string;
}

export interface SchoolPeriodItem {
  number: number;
  label: string;
  startMinute: number;
  endMinute: number;
  timeRange: string;
}

export interface SchoolTimetableEntryItem {
  id: string;
  termId: string;
  weekday: number;
  weekdayLabel: string;
  period: number;
  periodLabel: string;
  timeRange: string;
  weekPattern: string;
  weekPatternLabel: string;
  subjectId: string;
  subjectName: string;
  subjectShortName: string;
  subjectEmoji: string;
  color: string;
  teacher: string;
  room: string;
  memo: string;
}

export interface SchoolTermSummaryItem {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  current: boolean;
  alternatingWeeks: boolean;
  observePublicHolidays: boolean;
  audience: string;
  audienceLabel: string;
  preset: string;
  entryCount: number;
  weekdaysCsv: string;
}

export interface SchoolAssignmentItem {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  subjectEmoji: string;
  dueAtMs: number;
  dueLabel: string;
  done: boolean;
  memo: string;
  urgency: string;
  urgencyLabel: string;
  remind: boolean;
}

export interface SchoolExamSubjectItem {
  id: string;
  examId: string;
  subjectId: string;
  subjectName: string;
  subjectEmoji: string;
  date: string;
  period: number;
  scope: string;
  hasResult: boolean;
  score: number;
  maxScore: number;
  averageLabel: string;
  rank: number;
  resultMemo: string;
}

export interface SchoolExamItem {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
  countdownLabel: string;
  daysUntilStart: number;
  daysLeft: number;
  showOnProfile: boolean;
  memo: string;
  subjectCount: number;
  subjects: SchoolExamSubjectItem[];
}

export interface SchoolStudySessionItem {
  id: string;
  state: string;
  source: string;
  sourceLabel: string;
  subjectId: string;
  subjectName: string;
  subjectEmoji: string;
  memo: string;
  startedAtMs: number;
  startedAtLabel: string;
  endedAtMs: number;
  endedAtLabel: string;
  studiedSeconds: number;
  durationLabel: string;
  roomId: string;
  cheerCount: number;
  mode: string;
  timerState: string;
  timerPhase: string;
  timerPhaseLabel: string;
  round: number;
  elapsedSeconds: number;
  remainingSeconds: number;
}

export interface SchoolStudyingFriendItem {
  userId: string;
  handle: string;
  displayName: string;
  sessionId: string;
  state: string;
  stateLabel: string;
  subjectName: string;
  subjectEmoji: string;
  studiedSeconds: number;
  durationLabel: string;
  roomId: string;
  roomTitle: string;
}

export interface SchoolRoomSummaryItem {
  id: string;
  title: string;
  hostUserId: string;
  hostHandle: string;
  hostDisplayName: string;
  audience: string;
  audienceLabel: string;
  memberCount: number;
  memberCap: number;
  joined: boolean;
  invited: boolean;
  isHost: boolean;
  hostPresent: boolean;
  timerMode: string;
  timerState: string;
  timerPhase: string;
  timerPhaseLabel: string;
  timerText: string;
  round: number;
  rounds: number;
  topic: string;
  closed: boolean;
}

export interface SchoolRoomMemberItem {
  userId: string;
  handle: string;
  displayName: string;
  subjectName: string;
  subjectEmoji: string;
  studiedSeconds: number;
  durationLabel: string;
  isHost: boolean;
  isSelf: boolean;
}

export interface SchoolCampusCommunityItem {
  id: string;
  handle: string;
  name: string;
  description: string;
  categoryLabel: string;
  schoolName: string;
  memberCount: number;
  isMember: boolean;
  isRequested: boolean;
  statusLabel: string;
}

export interface SchoolClassmateItem {
  userId: string;
  handle: string;
  displayName: string;
  termName: string;
  nowStatus: string;
  nowLabel: string;
  subjectName: string;
  subjectEmoji: string;
  timeLabel: string;
}

export interface SchoolLayoutPresetOption {
  preset: string;
  name: string;
  description: string;
  periodCount: number;
}

export interface SchoolHomeData {
  schoolName: string;
  schoolCommunitiesCount: number;
  todayDate: string;
  todayLabel: string;
  dayKind: string;
  dayLabel: string;
  termName: string;
  hasTerm: boolean;
  hasCurrentClass: boolean;
  currentClass: SchoolScheduledClassItem;
  hasNextClass: boolean;
  nextClass: SchoolScheduledClassItem;
  todayClasses: SchoolScheduledClassItem[];
  dueAssignments: SchoolAssignmentItem[];
  openAssignmentsCount: number;
  overdueAssignmentsCount: number;
  upcomingExams: SchoolExamItem[];
  liveRooms: SchoolRoomSummaryItem[];
  studyingFriends: SchoolStudyingFriendItem[];
  todayStudiedSeconds: number;
  todayStudiedLabel: string;
  goalMinutes: number;
  goalReached: boolean;
  streakDays: number;
  studyVisibilityLabel: string;
  hasActiveSession: boolean;
  activeSession: SchoolStudySessionItem;
  error: string;
}

export interface SchoolTimetableData {
  terms: SchoolTermSummaryItem[];
  hasTerm: boolean;
  activeTerm: SchoolTermSummaryItem;
  periods: SchoolPeriodItem[];
  entries: SchoolTimetableEntryItem[];
  subjects: SchoolSubjectItem[];
  presets: SchoolLayoutPresetOption[];
  selectedWeekday: number;
  selectedWeekdayLabel: string;
  dayEntries: SchoolTimetableEntryItem[];
  error: string;
}

export interface SchoolStudyData {
  todayDate: string;
  todayStudiedLabel: string;
  weekStudiedLabel: string;
  totalStudiedLabel: string;
  goalMinutes: number;
  goalReached: boolean;
  streakDays: number;
  longestStreakDays: number;
  hasActiveSession: boolean;
  activeSession: SchoolStudySessionItem;
  sessions: SchoolStudySessionItem[];
  subjects: SchoolSubjectItem[];
  studyingFriends: SchoolStudyingFriendItem[];
  assignments: SchoolAssignmentItem[];
  openAssignmentsCount: number;
  overdueAssignmentsCount: number;
  exams: SchoolExamItem[];
  summaryTotalLabel: string;
  summaryDiffLabel: string;
  error: string;
}

export interface SchoolCampusData {
  mySchoolName: string;
  settings: SchoolSettingsData;
  searchQuery: string;
  mySchoolCommunities: SchoolCampusCommunityItem[];
  searchCommunities: SchoolCampusCommunityItem[];
  classmates: SchoolClassmateItem[];
  myRooms: SchoolRoomSummaryItem[];
  friendRooms: SchoolRoomSummaryItem[];
  publicRooms: SchoolRoomSummaryItem[];
  subjects: SchoolSubjectItem[];
  minorPublicHidden: boolean;
  error: string;
}

export interface SchoolRoomDetailData {
  found: boolean;
  room: SchoolRoomSummaryItem;
  members: SchoolRoomMemberItem[];
  subjects: SchoolSubjectItem[];
  mySubjectName: string;
  canJoin: boolean;
  canControlTimer: boolean;
  minorBlocked: boolean;
  error: string;
}

export interface SchoolActionResult {
  ok: boolean;
  itemId: string;
  routePath: string;
  message: string;
  error: string;
}

export interface SchoolRuntimeSnapshot {
  accountId: string;
  activeTermId: string;
  cachedSubjects: number;
  cachedRooms: number;
  deletedAssignmentIds: string[];
  deletedExamIds: string[];
  deletedSessionIds: string[];
  closedRoomIds: string[];
}

interface RoomMetaCache {
  audience: RoomAudience;
  invited: boolean;
  joined: boolean;
  hostId: string;
}

interface SchoolRuntimeState {
  accountId: string;
  activeTermId: string;
  cachedSubjects: Subject[];
  roomMeta: Map<string, RoomMetaCache>;
  deletedAssignmentIds: Set<string>;
  deletedExamIds: Set<string>;
  deletedSessionIds: Set<string>;
  closedRoomIds: Set<string>;
}

const runtimeState: SchoolRuntimeState = {
  accountId: "",
  activeTermId: "",
  cachedSubjects: [],
  roomMeta: new Map<string, RoomMetaCache>(),
  deletedAssignmentIds: new Set<string>(),
  deletedExamIds: new Set<string>(),
  deletedSessionIds: new Set<string>(),
  closedRoomIds: new Set<string>(),
};

function resetSchoolRuntimeState(): void {
  runtimeState.accountId = "";
  runtimeState.activeTermId = "";
  runtimeState.cachedSubjects = [];
  runtimeState.roomMeta.clear();
  runtimeState.deletedAssignmentIds.clear();
  runtimeState.deletedExamIds.clear();
  runtimeState.deletedSessionIds.clear();
  runtimeState.closedRoomIds.clear();
}

function syncRuntimeAccount(store: Store): string {
  const ctx = activeAuthContext(store);
  const nextAccountId = ctx?.accountId ?? "";
  if (runtimeState.accountId !== nextAccountId) {
    resetSchoolRuntimeState();
    runtimeState.accountId = nextAccountId;
  }
  return nextAccountId;
}

registerForget("school", () => {
  resetSchoolRuntimeState();
});

/** Exposed for unit tests to verify sign-out / session switch cleanup via `runForget()`. */
export function getSchoolRuntimeSnapshotForTests(): SchoolRuntimeSnapshot {
  return {
    accountId: runtimeState.accountId,
    activeTermId: runtimeState.activeTermId,
    cachedSubjects: runtimeState.cachedSubjects.length,
    cachedRooms: runtimeState.roomMeta.size,
    deletedAssignmentIds: [...runtimeState.deletedAssignmentIds].sort(),
    deletedExamIds: [...runtimeState.deletedExamIds].sort(),
    deletedSessionIds: [...runtimeState.deletedSessionIds].sort(),
    closedRoomIds: [...runtimeState.closedRoomIds].sort(),
  };
}

const SCHOOL_ERROR_MESSAGES_JA: Record<string, string> = {
  SETTINGS_INVALID: "スクール設定の値を確認してください。",
  SUBJECT_NAME_INVALID: "教科名は1〜40文字で入力してください。",
  SUBJECT_NAME_TAKEN: "同じ名前の教科がすでにあります。",
  COLOR_INVALID: "カラーコードの形式を確認してください。",
  TEXT_TOO_LONG: "文字数が上限を超えています。",
  SUBJECT_LIMIT_REACHED: "教科の登録数が上限に達しています。",
  SUBJECT_NOT_FOUND: "教科が見つかりません。",
  TERM_NAME_INVALID: "学期名は1〜40文字で入力してください。",
  DATE_RANGE_INVALID: "日付の範囲が正しくありません（終了日が開始日より前、または長すぎます）。",
  LAYOUT_INVALID: "時間割のコマ設定を確認してください。",
  WEEK_A_DATE_REQUIRED: "A週・B週を切り替える場合はA週の基準日を指定してください。",
  AUDIENCE_INVALID: "公開範囲の設定が正しくありません。",
  NOT_FRIENDS: "ともだちのみ指定できます。",
  TOO_MANY_SHARES: "共有する人数が上限を超えています。",
  TERM_LIMIT_REACHED: "学期の登録数が上限に達しています。",
  TERM_NOT_FOUND: "学期が見つかりませんでした。",
  NO_ENTRIES: "登録するコマを指定してください。",
  TOO_MANY_ENTRIES: "一度に登録できるコマ数の上限を超えています。",
  SLOT_INVALID: "そのコマはこの学期のレイアウトにありません。",
  WEEK_PATTERN_INVALID: "A週・B週の指定がこの学期の設定と一致しません。",
  TIMETABLE_NOT_SHARED: "この時間割は共有されていません。",
  SESSION_ALREADY_ACTIVE: "すでに別の勉強タイマーが動いています。",
  STUDY_MODE_REQUIRED: "タイマーの種類を選んでください。",
  POMODORO_INVALID: "ポモドーロの時間設定を確認してください。",
  NO_ACTIVE_SESSION: "進行中の勉強タイマーがありません。",
  SESSION_NOT_RUNNING: "タイマーが実行中ではありません。",
  SESSION_NOT_PAUSED: "タイマーが一時停止中ではありません。",
  ROOM_SESSION: "もくもく部屋のタイマーはホストが操作します。",
  NOT_POMODORO: "この操作はポモドーロタイマーのみ使えます。",
  TIME_RANGE_INVALID: "時間が正しくありません（1分以上24時間以内の過去の時間にしてください）。",
  SESSION_OVERLAPS: "その時間帯にはすでに勉強記録があります。",
  SESSION_NOT_FOUND: "その勉強記録は見つかりません。",
  SESSION_ACTIVE: "進行中のセッションは削除・時間変更できません。",
  NOT_STUDYING: "相手がいま勉強中ではないか、公開していません。",
  CANNOT_CHEER_SELF: "自分自身には「がんばれ!」を送れません。",
  CHEER_TOO_SOON: "さっき送ったばかりです。少し待ってね。",
  ROOM_TITLE_INVALID: "部屋の名前は1〜40文字で入力してください。",
  MEMBER_CAP_INVALID: "定員は2〜50人で指定してください。",
  ALREADY_HOSTING: "すでに開いている部屋があります。先に閉じてから作成してください。",
  ROOM_NOT_FOUND: "このもくもく部屋は見つかりませんでした。",
  NOT_HOST: "この操作は部屋のホストのみ行えます。",
  ROOM_CLOSED: "この部屋はすでに閉じられています。",
  ROOM_FULL: "この部屋は満員です。",
  NOT_IN_ROOM: "この部屋に入室していません。",
  TIMER_ACTION_REQUIRED: "タイマー操作を指定してください。",
  TIMER_ACTION_INVALID: "いまの状態ではそのタイマー操作を行えません。",
  REACTION_REQUIRED: "リアクションを選んでください。",
  USER_NOT_IN_ROOM: "そのメンバーは現在部屋にいません。",
  CANNOT_REMOVE_SELF: "自分自身は退室させられません。「部屋を出る」を使ってください。",
  EXAM_NAME_INVALID: "テスト名は1〜40文字で入力してください。",
  EXAM_LIMIT_REACHED: "テストの登録数が上限に達しています。",
  EXAM_NOT_FOUND: "このテストは見つかりませんでした。",
  EXAM_SUBJECT_NOT_FOUND: "テスト教科が見つかりません。",
  EXAM_SUBJECT_EXISTS: "この教科はすでにこのテストに登録されています。",
  DATE_OUTSIDE_EXAM: "テスト期間内の日付を指定してください。",
  PERIOD_INVALID: "コマ番号は1〜12で指定してください。",
  EXAM_SUBJECT_LIMIT_REACHED: "テスト教科の登録数が上限に達しています。",
  RESULT_INVALID: "点数・平均点・順位の値を確認してください。",
  ASSIGNMENT_TITLE_INVALID: "課題タイトルは1〜80文字で入力してください。",
  DUE_REQUIRED: "しめきり日時を入力してください。",
  DUE_INVALID: "しめきりは現在から2年以内で指定してください。",
  ASSIGNMENT_LIMIT_REACHED: "課題の登録数が上限に達しています。",
  ASSIGNMENT_NOT_FOUND: "この課題は見つかりませんでした。",
  INVALID_DATE: "日付は YYYY-MM-DD 形式で入力してください。",
  INVALID_ID: "指定されたIDが正しくありません。",
  SCHOOL_NAME_INVALID: "学校名は40文字以内で入力してください。",
};

function schoolErrorMessage(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = SCHOOL_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function okAction(message: string, itemId = "", routePath = ""): SchoolActionResult {
  return { ok: true, itemId, routePath, message, error: "" };
}

function errAction(error: unknown): SchoolActionResult {
  return { ok: false, itemId: "", routePath: "", message: "", error: schoolErrorMessage(error) };
}

function failAction(message: string): SchoolActionResult {
  return { ok: false, itemId: "", routePath: "", message: "", error: message };
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function parseYmdParts(raw: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function parseHhMm(raw: string): { hour: number; minute: number } | null {
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(raw.trim());
  if (!m) return null;
  return { hour: Number(m[1]), minute: Number(m[2]) };
}

function localDateTimeToEpochMs(
  ymdStr: string,
  hhmmStr: string,
  timeZone = DEFAULT_TIME_ZONE,
): number | null {
  const d = parseYmdParts(ymdStr);
  const t = parseHhMm(hhmmStr);
  if (!d || !t) return null;

  let guess = Date.UTC(d.year, d.month - 1, d.day, t.hour, t.minute, 0);
  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    for (let i = 0; i < 2; i += 1) {
      const parts = fmt.formatToParts(new Date(guess));
      const lookup = (type: string): number =>
        Number(parts.find((p) => p.type === type)?.value ?? 0);
      const rendered = Date.UTC(
        lookup("year"),
        lookup("month") - 1,
        lookup("day"),
        lookup("hour") % 24,
        lookup("minute"),
        lookup("second"),
      );
      const target = Date.UTC(d.year, d.month - 1, d.day, t.hour, t.minute, 0);
      const diff = target - rendered;
      if (diff === 0) break;
      guess += diff;
    }
    return guess;
  } catch {
    return Date.UTC(d.year, d.month - 1, d.day, t.hour - 9, t.minute, 0);
  }
}

function epochMsToTimestamp(ms: number): { seconds: bigint; nanos: number } | undefined {
  if (!Number.isFinite(ms) || ms <= 0) return undefined;
  const seconds = Math.floor(ms / 1000);
  const nanos = Math.max(0, Math.floor((ms - seconds * 1000) * 1_000_000));
  return { seconds: BigInt(seconds), nanos };
}

function formatEpochInZone(epochMs: number, timeZone = DEFAULT_TIME_ZONE): string {
  if (!Number.isFinite(epochMs) || epochMs <= 0) return "";
  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    const parts = fmt.formatToParts(new Date(epochMs));
    const get = (type: string): string => parts.find((p) => p.type === type)?.value ?? "";
    const y = get("year");
    const mo = get("month");
    const da = get("day");
    const hr = get("hour").padStart(2, "0");
    const mi = get("minute").padStart(2, "0");
    if (y && mo && da) return `${y}-${mo}-${da} ${hr}:${mi}`;
  } catch {
    // Fallback to UTC helper.
  }
  return formatRelativeDate(epochMs);
}

function formatClockMinute(minute: number): string {
  const m = Math.max(0, Math.floor(minute));
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return `${h}:${pad2(rem)}`;
}

function formatDurationJa(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  if (sec <= 0) return "0分";
  if (sec < 60) return "1分未満";
  const mins = Math.floor(sec / 60);
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hours === 0) return `${rem}分`;
  if (rem === 0) return `${hours}時間`;
  return `${hours}時間${rem}分`;
}

function formatTimerClock(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  if (hours > 0) return `${hours}:${pad2(mins)}:${pad2(rem)}`;
  return `${pad2(mins)}:${pad2(rem)}`;
}

function localizedTextJa(text: LocalizedText | undefined): string {
  if (!text) return "";
  return (text.ja || text.en || "").trim();
}

function isUserAllowed(
  user: UserSummary | undefined,
  myAccountId: string,
  isMinor: boolean,
): boolean {
  if (!user) return true;
  if (user.deleted) return false;
  if (isMinor && user.bot && user.id !== myAccountId) return false;
  return true;
}

function resolveUserLabel(
  user: UserSummary | undefined,
  fallback = "ともだち",
): { userId: string; handle: string; displayName: string } {
  if (!user) return { userId: "", handle: "", displayName: fallback };
  if (user.deleted) return { userId: user.id ?? "", handle: "", displayName: "退会済みユーザー" };
  const handle = user.handle ?? "";
  const displayName = (user.displayName ?? "").trim() || (handle ? `@${handle}` : fallback);
  return { userId: user.id ?? "", handle, displayName };
}

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if ((code >= 0 && code < 32) || code === 127) return true;
  }
  return false;
}

function isCommunityAdultFlagged(c: Community): boolean {
  const combined =
    `${(c.tags ?? []).join(" ")} ${c.name ?? ""} ${c.description ?? ""}`.toLowerCase();
  return /(?:^|[\s#,])(r18|r-18|nsfw|18\+|adult|アダルト|成人向け)(?:$|[\s#,])/i.test(combined);
}

function weekdayLabelJa(w: Weekday | number): string {
  switch (w) {
    case Weekday.MONDAY:
    case 1:
      return "月曜日";
    case Weekday.TUESDAY:
    case 2:
      return "火曜日";
    case Weekday.WEDNESDAY:
    case 3:
      return "水曜日";
    case Weekday.THURSDAY:
    case 4:
      return "木曜日";
    case Weekday.FRIDAY:
    case 5:
      return "金曜日";
    case Weekday.SATURDAY:
    case 6:
      return "土曜日";
    case Weekday.SUNDAY:
    case 7:
      return "日曜日";
    default:
      return "月曜日";
  }
}

function weekdayShortJa(w: Weekday | number): string {
  return weekdayLabelJa(w).slice(0, 1);
}

function weekPatternKey(p: WeekPattern): string {
  switch (p) {
    case WeekPattern.A:
      return "a";
    case WeekPattern.B:
      return "b";
    default:
      return "every";
  }
}

function weekPatternLabel(p: WeekPattern): string {
  switch (p) {
    case WeekPattern.A:
      return "A週";
    case WeekPattern.B:
      return "B週";
    default:
      return "毎週";
  }
}

function parseWeekPattern(raw: string): WeekPattern {
  switch (raw.trim().toLowerCase()) {
    case "a":
    case "week_a":
      return WeekPattern.A;
    case "b":
    case "week_b":
      return WeekPattern.B;
    default:
      return WeekPattern.EVERY;
  }
}

function timetableAudienceKey(a: TimetableAudience): string {
  switch (a) {
    case TimetableAudience.FRIENDS:
      return "friends";
    case TimetableAudience.CHOSEN:
      return "chosen";
    default:
      return "nobody";
  }
}

function timetableAudienceLabel(a: TimetableAudience): string {
  switch (a) {
    case TimetableAudience.FRIENDS:
      return "ともだち全員";
    case TimetableAudience.CHOSEN:
      return "えらんだともだち";
    default:
      return "自分だけ";
  }
}

function parseTimetableAudience(raw: string): TimetableAudience {
  switch (raw.trim().toLowerCase()) {
    case "friends":
      return TimetableAudience.FRIENDS;
    case "chosen":
      return TimetableAudience.CHOSEN;
    default:
      return TimetableAudience.NOBODY;
  }
}

function layoutPresetKey(preset: LayoutPreset): string {
  switch (preset) {
    case LayoutPreset.HIGH_SCHOOL_6:
      return "high_school_6";
    case LayoutPreset.HIGH_SCHOOL_7:
      return "high_school_7";
    case LayoutPreset.HIGH_SCHOOL_7_SHORT:
      return "high_school_7_short";
    case LayoutPreset.UNIVERSITY_90:
      return "university_90";
    case LayoutPreset.UNIVERSITY_100:
      return "university_100";
    case LayoutPreset.UNIVERSITY_105:
      return "university_105";
    default:
      return "custom";
  }
}

function parseLayoutPreset(raw: string): LayoutPreset {
  switch (raw.trim().toLowerCase()) {
    case "high_school_7":
      return LayoutPreset.HIGH_SCHOOL_7;
    case "high_school_7_short":
      return LayoutPreset.HIGH_SCHOOL_7_SHORT;
    case "university_90":
      return LayoutPreset.UNIVERSITY_90;
    case "university_100":
      return LayoutPreset.UNIVERSITY_100;
    case "university_105":
      return LayoutPreset.UNIVERSITY_105;
    case "custom":
      return LayoutPreset.CUSTOM;
    default:
      return LayoutPreset.HIGH_SCHOOL_6;
  }
}

function dayKindKey(kind: DayKind): string {
  switch (kind) {
    case DayKind.SCHOOL_DAY:
      return "school_day";
    case DayKind.DAY_OFF:
      return "day_off";
    case DayKind.HOLIDAY:
      return "holiday";
    default:
      return "out_of_term";
  }
}

function dayKindDefaultLabel(kind: DayKind): string {
  switch (kind) {
    case DayKind.SCHOOL_DAY:
      return "授業日";
    case DayKind.DAY_OFF:
      return "授業のない日";
    case DayKind.HOLIDAY:
      return "お休み";
    default:
      return "学期外";
  }
}

function classStatusMeta(status: ClassStatus): { key: string; label: string; takesPlace: boolean } {
  switch (status) {
    case ClassStatus.CANCELLED:
      return { key: "cancelled", label: "休講", takesPlace: false };
    case ClassStatus.REPLACED:
      return { key: "replaced", label: "変更", takesPlace: true };
    case ClassStatus.EXTRA:
      return { key: "extra", label: "補講", takesPlace: true };
    case ClassStatus.MOVED_AWAY:
      return { key: "moved_away", label: "移動", takesPlace: false };
    case ClassStatus.MOVED_HERE:
      return { key: "moved_here", label: "振替", takesPlace: true };
    default:
      return { key: "scheduled", label: "予定通り", takesPlace: true };
  }
}

function studyModeKey(mode: StudyMode): string {
  return mode === StudyMode.STOPWATCH ? "stopwatch" : "pomodoro";
}

function parseStudyMode(raw: string): StudyMode {
  return raw.trim().toLowerCase() === "stopwatch" ? StudyMode.STOPWATCH : StudyMode.POMODORO;
}

function timerStateKey(state: TimerState): string {
  switch (state) {
    case TimerState.RUNNING:
      return "running";
    case TimerState.PAUSED:
      return "paused";
    default:
      return "idle";
  }
}

function timerPhaseMeta(phase: TimerPhase, state: TimerState): { key: string; label: string } {
  if (state === TimerState.IDLE) return { key: "work", label: "スタート待ち" };
  if (state === TimerState.PAUSED) return { key: "work", label: "一時停止中" };
  switch (phase) {
    case TimerPhase.BREAK:
      return { key: "break", label: "休憩" };
    case TimerPhase.LONG_BREAK:
      return { key: "long_break", label: "長い休憩" };
    default:
      return { key: "work", label: "集中" };
  }
}

function roomAudienceMeta(a: RoomAudience): { key: string; label: string } {
  switch (a) {
    case RoomAudience.PUBLIC:
      return { key: "public", label: "だれでも" };
    case RoomAudience.INVITED:
      return { key: "invited", label: "招待だけ" };
    default:
      return { key: "friends", label: "ともだち" };
  }
}

function parseRoomAudience(raw: string): RoomAudience {
  switch (raw.trim().toLowerCase()) {
    case "public":
      return RoomAudience.PUBLIC;
    case "invited":
      return RoomAudience.INVITED;
    default:
      return RoomAudience.FRIENDS;
  }
}

function assignmentUrgencyMeta(urgency: AssignmentUrgency): { key: string; label: string } {
  switch (urgency) {
    case AssignmentUrgency.OVERDUE:
      return { key: "overdue", label: "期限切れ" };
    case AssignmentUrgency.TODAY:
      return { key: "today", label: "今日まで" };
    case AssignmentUrgency.TOMORROW:
      return { key: "tomorrow", label: "明日まで" };
    case AssignmentUrgency.THIS_WEEK:
      return { key: "this_week", label: "今週中" };
    case AssignmentUrgency.DONE:
      return { key: "done", label: "完了" };
    default:
      return { key: "later", label: "あとで" };
  }
}

function examCountdownText(exam: Exam): string {
  if (exam.status === ExamStatus.FINISHED) return "おわったよ";
  if (exam.status === ExamStatus.ONGOING) {
    return `テスト期間中（あと${safeInt(exam.daysLeft)}日）`;
  }
  const until = safeInt(exam.daysUntilStart);
  return until <= 0 ? "今日から!" : `あと${until}日`;
}

function examStatusKey(status: ExamStatus): string {
  switch (status) {
    case ExamStatus.ONGOING:
      return "ongoing";
    case ExamStatus.FINISHED:
      return "finished";
    default:
      return "upcoming";
  }
}

function emptySettingsData(): SchoolSettingsData {
  return {
    classSoonMinutes: 0,
    studyVisibility: "friends",
    studyVisibilityLabel: "ともだち",
    shareStudyActivity: true,
    joinRanking: false,
    cheerNotifications: false,
    dailyGoalMinutes: 0,
    pomodoroWorkMinutes: 25,
    pomodoroBreakMinutes: 5,
    pomodoroLongBreakMinutes: 15,
    pomodoroRounds: 4,
    assignmentReminders: true,
  };
}

function mapSettings(s: SchoolSettings | undefined): SchoolSettingsData {
  if (!s) return emptySettingsData();
  const isNobody = s.studyVisibility === StudyVisibility.NOBODY;
  return {
    classSoonMinutes: safeInt(s.classSoonMinutes),
    studyVisibility: isNobody ? "nobody" : "friends",
    studyVisibilityLabel: isNobody ? "非公開（自分だけ）" : "ともだち",
    shareStudyActivity: Boolean(s.shareStudyActivity),
    joinRanking: Boolean(s.joinRanking),
    cheerNotifications: Boolean(s.cheerNotifications),
    dailyGoalMinutes: safeInt(s.dailyGoalMinutes),
    pomodoroWorkMinutes: safeInt(s.pomodoro?.workMinutes) || 25,
    pomodoroBreakMinutes: safeInt(s.pomodoro?.breakMinutes) || 5,
    pomodoroLongBreakMinutes: safeInt(s.pomodoro?.longBreakMinutes) || 15,
    pomodoroRounds: safeInt(s.pomodoro?.rounds) || 4,
    assignmentReminders: Boolean(s.assignmentReminders),
  };
}

function mapSubjectItem(s: Subject): SchoolSubjectItem {
  return {
    id: s.id ?? "",
    name: s.name ?? "",
    shortName: s.shortName ?? "",
    color: s.color || "#633ee8",
    emoji: s.emoji || "📘",
    teacher: s.teacher ?? "",
    room: s.room ?? "",
    archived: Boolean(s.archived),
  };
}

function emptyScheduledClass(): SchoolScheduledClassItem {
  return {
    key: "",
    date: "",
    period: 0,
    periodLabel: "",
    timeRange: "",
    startMinute: 0,
    endMinute: 0,
    status: "scheduled",
    statusLabel: "",
    takesPlace: false,
    subjectId: "",
    subjectName: "",
    subjectEmoji: "",
    teacher: "",
    room: "",
    color: "",
    memo: "",
    entryId: "",
    changeId: "",
  };
}

function mapScheduledClass(c: ScheduledClass, index: number): SchoolScheduledClassItem {
  const st = classStatusMeta(c.status);
  const startMinute = safeInt(c.startMinute);
  const endMinute = safeInt(c.endMinute);
  const period = safeInt(c.period);
  return {
    key: c.entryId || c.changeId || `${c.date}-${period}-${index}`,
    date: c.date ?? "",
    period,
    periodLabel: period > 0 ? `${period}限` : "",
    timeRange:
      startMinute > 0 || endMinute > 0
        ? `${formatClockMinute(startMinute)}〜${formatClockMinute(endMinute)}`
        : "",
    startMinute,
    endMinute,
    status: st.key,
    statusLabel: st.label,
    takesPlace: st.takesPlace,
    subjectId: c.subject?.id ?? "",
    subjectName: c.subject?.name ?? "授業",
    subjectEmoji: c.subject?.emoji || "📘",
    teacher: c.teacher || c.subject?.teacher || "",
    room: c.room || c.subject?.room || "",
    color: c.color || c.subject?.color || "#633ee8",
    memo: c.memo ?? "",
    entryId: c.entryId ?? "",
    changeId: c.changeId ?? "",
  };
}

function mapPeriodItem(p: Period): SchoolPeriodItem {
  const number = safeInt(p.number);
  const startMinute = safeInt(p.startMinute);
  const endMinute = safeInt(p.endMinute);
  return {
    number,
    label: p.label || `${number}限`,
    startMinute,
    endMinute,
    timeRange: `${formatClockMinute(startMinute)}〜${formatClockMinute(endMinute)}`,
  };
}

function emptyTermSummary(): SchoolTermSummaryItem {
  return {
    id: "",
    name: "",
    startDate: "",
    endDate: "",
    current: false,
    alternatingWeeks: false,
    observePublicHolidays: true,
    audience: "nobody",
    audienceLabel: "自分だけ",
    preset: "high_school_6",
    entryCount: 0,
    weekdaysCsv: "1,2,3,4,5",
  };
}

function mapTermSummary(t: Term): SchoolTermSummaryItem {
  const weekdays = (t.layout?.weekdays ?? [])
    .map((w) => safeInt(w))
    .filter((w) => w >= 1 && w <= 7);
  return {
    id: t.id ?? "",
    name: t.name ?? "",
    startDate: t.startDate ?? "",
    endDate: t.endDate ?? "",
    current: Boolean(t.current),
    alternatingWeeks: Boolean(t.alternatingWeeks),
    observePublicHolidays: Boolean(t.observePublicHolidays),
    audience: timetableAudienceKey(t.audience),
    audienceLabel: timetableAudienceLabel(t.audience),
    preset: layoutPresetKey(t.layout?.preset ?? LayoutPreset.CUSTOM),
    entryCount: safeInt(t.entryCount),
    weekdaysCsv: (weekdays.length > 0 ? weekdays : [1, 2, 3, 4, 5]).join(","),
  };
}

function mapTimetableEntry(
  e: TimetableEntry,
  periodMap: Map<number, SchoolPeriodItem>,
): SchoolTimetableEntryItem {
  const period = safeInt(e.period);
  const pInfo = periodMap.get(period);
  return {
    id: e.id ?? "",
    termId: e.termId ?? "",
    weekday: safeInt(e.weekday) || 1,
    weekdayLabel: weekdayLabelJa(e.weekday),
    period,
    periodLabel: pInfo?.label || `${period}限`,
    timeRange: pInfo?.timeRange ?? "",
    weekPattern: weekPatternKey(e.weekPattern),
    weekPatternLabel: weekPatternLabel(e.weekPattern),
    subjectId: e.subject?.id ?? "",
    subjectName: e.subject?.name ?? "未設定",
    subjectShortName: e.subject?.shortName || e.subject?.name || "",
    subjectEmoji: e.subject?.emoji || "📘",
    color: e.color || e.subject?.color || "#633ee8",
    teacher: e.teacher || e.subject?.teacher || "",
    room: e.room || e.subject?.room || "",
    memo: e.memo ?? "",
  };
}

function mapAssignment(a: Assignment, timeZone = DEFAULT_TIME_ZONE): SchoolAssignmentItem {
  const dueAtMs = timestampToEpochMs(a.dueAt);
  const urg = assignmentUrgencyMeta(a.urgency);
  return {
    id: a.id ?? "",
    title: a.title ?? "",
    subjectId: a.subject?.id ?? "",
    subjectName: a.subject?.name ?? "",
    subjectEmoji: a.subject?.emoji || "📝",
    dueAtMs,
    dueLabel: formatEpochInZone(dueAtMs, timeZone),
    done: Boolean(a.done),
    memo: a.memo ?? "",
    urgency: urg.key,
    urgencyLabel: urg.label,
    remind: Boolean(a.remind),
  };
}

function mapExamSubject(es: ExamSubject): SchoolExamSubjectItem {
  const res = es.result;
  const hasResult = Boolean(res && res.score !== undefined);
  return {
    id: es.id ?? "",
    examId: es.examId ?? "",
    subjectId: es.subject?.id ?? "",
    subjectName: es.subject?.name ?? "教科",
    subjectEmoji: es.subject?.emoji || "📄",
    date: es.date ?? "",
    period: safeInt(es.period),
    scope: es.scope ?? "",
    hasResult,
    score: safeInt(res?.score),
    maxScore: safeInt(res?.maxScore) || 100,
    averageLabel: typeof res?.average === "number" ? String(res.average) : "",
    rank: safeInt(res?.rank),
    resultMemo: res?.memo ?? "",
  };
}

function mapExam(exam: Exam): SchoolExamItem {
  const subjects = (exam.subjects ?? []).map(mapExamSubject);
  return {
    id: exam.id ?? "",
    name: exam.name ?? "",
    startDate: exam.startDate ?? "",
    endDate: exam.endDate ?? "",
    status: examStatusKey(exam.status),
    countdownLabel: examCountdownText(exam),
    daysUntilStart: safeInt(exam.daysUntilStart),
    daysLeft: safeInt(exam.daysLeft),
    showOnProfile: Boolean(exam.showOnProfile),
    memo: exam.memo ?? "",
    subjectCount: subjects.length,
    subjects,
  };
}

function emptyStudySession(): SchoolStudySessionItem {
  return {
    id: "",
    state: "ended",
    source: "timer",
    sourceLabel: "タイマー",
    subjectId: "",
    subjectName: "",
    subjectEmoji: "⏱️",
    memo: "",
    startedAtMs: 0,
    startedAtLabel: "",
    endedAtMs: 0,
    endedAtLabel: "",
    studiedSeconds: 0,
    durationLabel: "0分",
    roomId: "",
    cheerCount: 0,
    mode: "pomodoro",
    timerState: "idle",
    timerPhase: "work",
    timerPhaseLabel: "スタート待ち",
    round: 1,
    elapsedSeconds: 0,
    remainingSeconds: 0,
  };
}

function sessionSourceMeta(source: SessionSource): { key: string; label: string } {
  switch (source) {
    case SessionSource.ROOM:
      return { key: "room", label: "もくもく部屋" };
    case SessionSource.MANUAL:
      return { key: "manual", label: "手入力" };
    default:
      return { key: "timer", label: "タイマー" };
  }
}

function sessionStateKey(state: SessionState): string {
  switch (state) {
    case SessionState.RUNNING:
      return "running";
    case SessionState.PAUSED:
      return "paused";
    default:
      return "ended";
  }
}

function mapStudySession(s: StudySession, timeZone = DEFAULT_TIME_ZONE): SchoolStudySessionItem {
  const src = sessionSourceMeta(s.source);
  const startedAtMs = timestampToEpochMs(s.startedAt);
  const endedAtMs = timestampToEpochMs(s.endedAt);
  const studiedSeconds = safeInt(s.studiedSeconds);
  const tSnap: TimerSnapshot | undefined = s.timer;
  const tState = tSnap?.state ?? TimerState.IDLE;
  const phase = timerPhaseMeta(tSnap?.phase ?? TimerPhase.WORK, tState);
  return {
    id: s.id ?? "",
    state: sessionStateKey(s.state),
    source: src.key,
    sourceLabel: src.label,
    subjectId: s.subject?.id ?? "",
    subjectName: s.subject?.name ?? "フリー学習",
    subjectEmoji: s.subject?.emoji || "⏱️",
    memo: s.memo ?? "",
    startedAtMs,
    startedAtLabel: formatEpochInZone(startedAtMs, timeZone),
    endedAtMs,
    endedAtLabel: formatEpochInZone(endedAtMs, timeZone),
    studiedSeconds,
    durationLabel: formatDurationJa(studiedSeconds),
    roomId: s.roomId ?? "",
    cheerCount: safeInt(s.cheerCount),
    mode: studyModeKey(tSnap?.mode ?? StudyMode.POMODORO),
    timerState: timerStateKey(tState),
    timerPhase: phase.key,
    timerPhaseLabel: phase.label,
    round: safeInt(tSnap?.round) || 1,
    elapsedSeconds: safeInt(tSnap?.elapsedSeconds),
    remainingSeconds: safeInt(tSnap?.phaseRemainingSeconds),
  };
}

function mapStudyingFriend(f: StudyingFriend): SchoolStudyingFriendItem {
  const u = resolveUserLabel(f.user, "ともだち");
  const studiedSeconds = safeInt(f.studiedSeconds);
  const paused = f.state === SessionState.PAUSED;
  const resting = f.phase === TimerPhase.BREAK || f.phase === TimerPhase.LONG_BREAK;
  return {
    userId: u.userId,
    handle: u.handle,
    displayName: u.displayName,
    sessionId: f.sessionId ?? "",
    state: paused ? "paused" : "running",
    stateLabel: paused ? "一時停止中" : resting ? "休憩中" : "勉強中",
    subjectName: f.subject?.name ?? "勉強中",
    subjectEmoji: f.subject?.emoji || "✏️",
    studiedSeconds,
    durationLabel: formatDurationJa(studiedSeconds),
    roomId: f.roomId ?? "",
    roomTitle: f.roomTitle ?? "",
  };
}

function emptyRoomSummary(id = ""): SchoolRoomSummaryItem {
  return {
    id,
    title: "",
    hostUserId: "",
    hostHandle: "",
    hostDisplayName: "",
    audience: "friends",
    audienceLabel: "ともだち",
    memberCount: 0,
    memberCap: 10,
    joined: false,
    invited: false,
    isHost: false,
    hostPresent: false,
    timerMode: "pomodoro",
    timerState: "idle",
    timerPhase: "work",
    timerPhaseLabel: "スタート待ち",
    timerText: "25:00",
    round: 1,
    rounds: 4,
    topic: "",
    closed: false,
  };
}

function recordRoomMeta(room: StudyRoom): void {
  if (!room.id) return;
  runtimeState.roomMeta.set(room.id, {
    audience: room.audience,
    invited: Boolean(room.invited),
    joined: Boolean(room.joined),
    hostId: room.host?.id ?? "",
  });
}

function mapRoomSummary(room: StudyRoom, myAccountId: string): SchoolRoomSummaryItem {
  recordRoomMeta(room);
  const host = resolveUserLabel(room.host, "ホスト");
  const aud = roomAudienceMeta(room.audience);
  const snap = room.timer;
  const mode = snap?.mode ?? StudyMode.POMODORO;
  const tState = snap?.state ?? TimerState.IDLE;
  const phase = timerPhaseMeta(snap?.phase ?? TimerPhase.WORK, tState);
  const remaining = safeInt(snap?.phaseRemainingSeconds);
  const elapsed = safeInt(snap?.elapsedSeconds);
  const defaultWorkSec = (safeInt(snap?.pomodoro?.workMinutes) || 25) * 60;
  const timerSec =
    mode === StudyMode.POMODORO
      ? tState === TimerState.IDLE
        ? defaultWorkSec
        : remaining > 0
          ? remaining
          : defaultWorkSec
      : elapsed;

  return {
    id: room.id ?? "",
    title: room.title ?? "",
    hostUserId: host.userId,
    hostHandle: host.handle,
    hostDisplayName: host.displayName,
    audience: aud.key,
    audienceLabel: aud.label,
    memberCount: safeInt(room.memberCount),
    memberCap: safeInt(room.memberCap) || 10,
    joined: Boolean(room.joined),
    invited: Boolean(room.invited),
    isHost: host.userId !== "" && host.userId === myAccountId,
    hostPresent: Boolean(room.hostPresent),
    timerMode: studyModeKey(mode),
    timerState: timerStateKey(tState),
    timerPhase: phase.key,
    timerPhaseLabel: phase.label,
    timerText: formatTimerClock(timerSec),
    round: safeInt(snap?.round) || 1,
    rounds: safeInt(snap?.pomodoro?.rounds) || 4,
    topic: room.topic ?? "",
    closed: Boolean(room.closedAt) || runtimeState.closedRoomIds.has(room.id ?? ""),
  };
}

function mapRoomMember(m: RoomMember, myAccountId: string): SchoolRoomMemberItem {
  const u = resolveUserLabel(m.user, "メンバー");
  const studiedSeconds = safeInt(m.studiedSeconds);
  return {
    userId: u.userId,
    handle: u.handle,
    displayName: u.displayName,
    subjectName: m.subject?.name ?? "フリー学習",
    subjectEmoji: m.subject?.emoji || "📖",
    studiedSeconds,
    durationLabel: formatDurationJa(studiedSeconds),
    isHost: Boolean(m.host),
    isSelf: u.userId !== "" && u.userId === myAccountId,
  };
}

function mapCampusCommunity(c: Community): SchoolCampusCommunityItem {
  const status = c.viewer?.status ?? MembershipStatus.UNSPECIFIED;
  const isMember = status === MembershipStatus.MEMBER;
  const isRequested = status === MembershipStatus.REQUESTED;
  let categoryLabel = "コミュニティ";
  if (c.category === CommunityCategory.SCHOOL) categoryLabel = "学校";
  else if (c.category === CommunityCategory.CLUB) categoryLabel = "部活・サークル";
  else if (c.category === CommunityCategory.STUDY) categoryLabel = "勉強";
  return {
    id: c.id ?? "",
    handle: c.handle ?? "",
    name: c.name ?? "",
    description: c.description ?? "",
    categoryLabel,
    schoolName: c.schoolName ?? "",
    memberCount: safeInt(c.memberCount),
    isMember,
    isRequested,
    statusLabel: isMember ? "参加中" : isRequested ? "承認待ち" : "未参加",
  };
}

function emptyHomeData(error = ""): SchoolHomeData {
  return {
    schoolName: "",
    schoolCommunitiesCount: 0,
    todayDate: "",
    todayLabel: "",
    dayKind: "out_of_term",
    dayLabel: "",
    termName: "",
    hasTerm: false,
    hasCurrentClass: false,
    currentClass: emptyScheduledClass(),
    hasNextClass: false,
    nextClass: emptyScheduledClass(),
    todayClasses: [],
    dueAssignments: [],
    openAssignmentsCount: 0,
    overdueAssignmentsCount: 0,
    upcomingExams: [],
    liveRooms: [],
    studyingFriends: [],
    todayStudiedSeconds: 0,
    todayStudiedLabel: "0分",
    goalMinutes: 0,
    goalReached: false,
    streakDays: 0,
    studyVisibilityLabel: "ともだち",
    hasActiveSession: false,
    activeSession: emptyStudySession(),
    error,
  };
}

function emptyTimetableData(selectedWeekday = 1, error = ""): SchoolTimetableData {
  return {
    terms: [],
    hasTerm: false,
    activeTerm: emptyTermSummary(),
    periods: [],
    entries: [],
    subjects: [],
    presets: [],
    selectedWeekday,
    selectedWeekdayLabel: weekdayLabelJa(selectedWeekday),
    dayEntries: [],
    error,
  };
}

function emptyStudyData(error = ""): SchoolStudyData {
  return {
    todayDate: "",
    todayStudiedLabel: "0分",
    weekStudiedLabel: "0分",
    totalStudiedLabel: "0分",
    goalMinutes: 0,
    goalReached: false,
    streakDays: 0,
    longestStreakDays: 0,
    hasActiveSession: false,
    activeSession: emptyStudySession(),
    sessions: [],
    subjects: [],
    studyingFriends: [],
    assignments: [],
    openAssignmentsCount: 0,
    overdueAssignmentsCount: 0,
    exams: [],
    summaryTotalLabel: "0分",
    summaryDiffLabel: "",
    error,
  };
}

function emptyCampusData(searchQuery = "", isMinor = false, error = ""): SchoolCampusData {
  return {
    mySchoolName: "",
    settings: emptySettingsData(),
    searchQuery,
    mySchoolCommunities: [],
    searchCommunities: [],
    classmates: [],
    myRooms: [],
    friendRooms: [],
    publicRooms: [],
    subjects: [],
    minorPublicHidden: isMinor,
    error,
  };
}

function emptyRoomDetailData(roomId = "", error = ""): SchoolRoomDetailData {
  return {
    found: false,
    room: emptyRoomSummary(roomId),
    members: [],
    subjects: [],
    mySubjectName: "",
    canJoin: false,
    canControlTimer: false,
    minorBlocked: false,
    error,
  };
}

function unwrapSettled<T>(res: PromiseSettledResult<T>): T | null {
  if (res.status === "fulfilled") return res.value;
  if (isBakeError(res.reason)) throw res.reason;
  return null;
}

/** Loads the School Home summary: my school, today's classes, due items, live rooms & friends. */
export async function schoolLoadHome(
  args: [number?, boolean?] | [],
  store: Store,
): Promise<SchoolHomeData> {
  const [authGen = 0, isMinor = false] = args ?? [];
  if (authGen <= 0) return emptyHomeData();
  const ctx = activeAuthContext(store);
  if (!ctx) return emptyHomeData("ログインが必要です。");
  syncRuntimeAccount(store);

  try {
    const [
      settingsRes,
      nowRes,
      progressRes,
      currentSessionRes,
      termsRes,
      assignmentsRes,
      examsRes,
      myRoomsRes,
      friendRoomsRes,
      studyingFriendsRes,
      meRes,
      schoolCommRes,
    ] = await Promise.allSettled([
      callAuthedUnary(store, SchoolService.method.getSchoolSettings, {}),
      callAuthedUnary(store, TimetableService.method.getNow, { userId: "" }),
      callAuthedUnary(store, StudyService.method.getStudyProgress, {}),
      callAuthedUnary(store, StudyService.method.getCurrentStudySession, {}),
      callAuthedUnary(store, TimetableService.method.listTerms, {}),
      callAuthedUnary(store, AssignmentService.method.listAssignments, {
        filter: AssignmentFilter.OPEN,
        subjectId: "",
        page: { limit: 10, cursor: "" },
      }),
      callAuthedUnary(store, ExamService.method.listExams, {}),
      callAuthedUnary(store, StudyRoomService.method.listStudyRooms, {
        scope: RoomScope.MINE,
        page: { limit: 10, cursor: "" },
      }),
      callAuthedUnary(store, StudyRoomService.method.listStudyRooms, {
        scope: RoomScope.FRIENDS,
        page: { limit: 10, cursor: "" },
      }),
      callAuthedUnary(store, StudyService.method.listStudyingFriends, {}),
      callAuthedUnary(store, AccountService.method.getMe, {}),
      callAuthedUnary(store, CommunityDiscoveryService.method.listSchoolCommunities, {
        page: { limit: 10, cursor: "" },
      }),
    ]);

    const settingsVal = unwrapSettled(settingsRes);
    const nowVal = unwrapSettled(nowRes);
    const progressVal = unwrapSettled(progressRes);
    const currentSessVal = unwrapSettled(currentSessionRes);
    const termsVal = unwrapSettled(termsRes);
    const assignmentsVal = unwrapSettled(assignmentsRes);
    const examsVal = unwrapSettled(examsRes);
    const myRoomsVal = unwrapSettled(myRoomsRes);
    const friendRoomsVal = unwrapSettled(friendRoomsRes);
    const studyingFriendsVal = unwrapSettled(studyingFriendsRes);
    const meVal = unwrapSettled(meRes);
    const schoolCommVal = unwrapSettled(schoolCommRes);

    const coreAllFailed =
      !settingsVal && !nowVal && !progressVal && !termsVal && !assignmentsVal && !examsVal;
    if (coreAllFailed) {
      const firstErr = [settingsRes, nowRes, progressRes, termsRes].find(
        (r): r is PromiseRejectedResult => r.status === "rejected",
      );
      return emptyHomeData(
        firstErr ? schoolErrorMessage(firstErr.reason) : "読み込みに失敗しました。",
      );
    }

    const me = meVal?.me;
    const timeZone = me?.timeZone || DEFAULT_TIME_ZONE;
    const schoolName = me?.schoolName || schoolCommVal?.schoolName || "";
    const schoolCommunitiesCount = (schoolCommVal?.communities ?? []).filter(
      (c) => !(isMinor && isCommunityAdultFlagged(c)),
    ).length;

    const progress: StudyProgress | undefined = progressVal?.progress;
    const serverMs = timestampToEpochMs(nowVal?.now?.serverTime);
    const todayDate =
      progress?.date ||
      (serverMs > 0 ? formatEpochInZone(serverMs, timeZone).slice(0, 10) : "") ||
      nowVal?.now?.current?.date ||
      nowVal?.now?.next?.date ||
      "";

    let dayResVal: Awaited<
      ReturnType<
        typeof callAuthedUnary<
          typeof TimetableService.method.getDay.input,
          typeof TimetableService.method.getDay.output
        >
      >
    > | null = null;
    try {
      dayResVal = await callAuthedUnary(store, TimetableService.method.getDay, {
        date: todayDate,
        userId: "",
      });
    } catch (err) {
      if (isBakeError(err)) throw err;
    }

    const day = dayResVal?.day;
    const todayClasses = (day?.classes ?? []).map((c, idx) => mapScheduledClass(c, idx));
    const currentRaw = nowVal?.now?.current;
    const nextRaw = nowVal?.now?.next;
    const hasCurrentClass = Boolean(currentRaw?.subject);
    const hasNextClass = Boolean(nextRaw?.subject);

    const dueAssignments = (assignmentsVal?.assignments ?? [])
      .filter((a) => a.id && !runtimeState.deletedAssignmentIds.has(a.id))
      .slice(0, 5)
      .map((a) => mapAssignment(a, timeZone));

    const upcomingExams = (examsVal?.exams ?? [])
      .filter(
        (e) => e.id && !runtimeState.deletedExamIds.has(e.id) && e.status !== ExamStatus.FINISHED,
      )
      .slice(0, 4)
      .map(mapExam);

    const seenRoomIds = new Set<string>();
    const combinedRooms: SchoolRoomSummaryItem[] = [];
    for (const r of [...(myRoomsVal?.rooms ?? []), ...(friendRoomsVal?.rooms ?? [])]) {
      if (!r.id || seenRoomIds.has(r.id) || runtimeState.closedRoomIds.has(r.id)) continue;
      if (
        isMinor &&
        r.audience === RoomAudience.PUBLIC &&
        !r.joined &&
        !r.invited &&
        r.host?.id !== ctx.accountId
      ) {
        continue;
      }
      seenRoomIds.add(r.id);
      combinedRooms.push(mapRoomSummary(r, ctx.accountId));
    }

    const studyingFriends = (studyingFriendsVal?.friends ?? [])
      .filter((f) => isUserAllowed(f.user, ctx.accountId, isMinor))
      .map(mapStudyingFriend);

    const settings = mapSettings(settingsVal?.settings);
    const activeSessRaw = currentSessVal?.session;
    const hasActiveSession = Boolean(
      activeSessRaw?.id && activeSessRaw.state !== SessionState.ENDED,
    );
    const todayStudiedSeconds = safeInt(progress?.todaySeconds);
    const resolvedToday = day?.date || todayDate;
    const dayKind = day ? dayKindKey(day.kind) : "out_of_term";
    const dayLabel = day?.label || (day ? dayKindDefaultLabel(day.kind) : "");
    const termsList = termsVal?.terms ?? [];
    const activeTermName =
      day?.termName || termsList.find((t) => t.current)?.name || termsList[0]?.name || "";

    return {
      schoolName,
      schoolCommunitiesCount,
      todayDate: resolvedToday,
      todayLabel: resolvedToday
        ? `${resolvedToday} (${weekdayShortJa(day?.weekday ?? Weekday.UNSPECIFIED)})`
        : "きょう",
      dayKind,
      dayLabel,
      termName: activeTermName,
      hasTerm: termsList.length > 0,
      hasCurrentClass,
      currentClass: currentRaw ? mapScheduledClass(currentRaw, 0) : emptyScheduledClass(),
      hasNextClass,
      nextClass: nextRaw ? mapScheduledClass(nextRaw, 1) : emptyScheduledClass(),
      todayClasses,
      dueAssignments,
      openAssignmentsCount: safeInt(assignmentsVal?.openCount) || dueAssignments.length,
      overdueAssignmentsCount: safeInt(assignmentsVal?.overdueCount),
      upcomingExams,
      liveRooms: combinedRooms.slice(0, 6),
      studyingFriends,
      todayStudiedSeconds,
      todayStudiedLabel: formatDurationJa(todayStudiedSeconds),
      goalMinutes: safeInt(progress?.goalMinutes) || settings.dailyGoalMinutes,
      goalReached: Boolean(progress?.goalReached),
      streakDays: safeInt(progress?.streakDays),
      studyVisibilityLabel: settings.studyVisibilityLabel,
      hasActiveSession,
      activeSession: activeSessRaw ? mapStudySession(activeSessRaw, timeZone) : emptyStudySession(),
      error: "",
    };
  } catch (error) {
    return emptyHomeData(schoolErrorMessage(error));
  }
}

/** Loads timetable terms, subjects, layout presets, and entries filtered for the chosen weekday. */
export async function schoolLoadTimetable(
  args: [number?, string?, number?, boolean?] | [],
  store: Store,
): Promise<SchoolTimetableData> {
  const [authGen = 0, rawTermId = "", rawWeekday = 1, _isMinor = false] = args ?? [];
  const selectedWeekday =
    Number.isFinite(rawWeekday) && rawWeekday >= 1 && rawWeekday <= 7 ? Math.trunc(rawWeekday) : 1;
  if (authGen <= 0) return emptyTimetableData(selectedWeekday);
  const ctx = activeAuthContext(store);
  if (!ctx) return emptyTimetableData(selectedWeekday, "ログインが必要です。");
  syncRuntimeAccount(store);

  try {
    const [termsRes, subjectsRes, presetsRes] = await Promise.allSettled([
      callAuthedUnary(store, TimetableService.method.listTerms, {}),
      callAuthedUnary(store, TimetableService.method.listSubjects, { includeArchived: false }),
      callAuthedUnary(store, TimetableService.method.listLayoutPresets, {}),
    ]);

    const termsVal = unwrapSettled(termsRes);
    const subjectsVal = unwrapSettled(subjectsRes);
    const presetsVal = unwrapSettled(presetsRes);

    if (!termsVal && !subjectsVal && !presetsVal) {
      const firstErr = [termsRes, subjectsRes, presetsRes].find(
        (r): r is PromiseRejectedResult => r.status === "rejected",
      );
      return emptyTimetableData(
        selectedWeekday,
        firstErr ? schoolErrorMessage(firstErr.reason) : "時間割の読み込みに失敗しました。",
      );
    }

    const rawSubjects = subjectsVal?.subjects ?? [];
    runtimeState.cachedSubjects = rawSubjects;
    const subjects = rawSubjects.filter((s) => !s.archived).map(mapSubjectItem);

    const presets: SchoolLayoutPresetOption[] = (presetsVal?.presets ?? []).map(
      (p: LayoutPresetInfo) => ({
        preset: layoutPresetKey(p.preset),
        name: localizedTextJa(p.name) || layoutPresetKey(p.preset),
        description: localizedTextJa(p.description),
        periodCount: (p.layout?.periods ?? []).length,
      }),
    );

    const termsList = termsVal?.terms ?? [];
    const terms = termsList.map(mapTermSummary);

    const requestedTermId = rawTermId.trim();
    const chosenTermId =
      (requestedTermId && termsList.some((t) => t.id === requestedTermId) ? requestedTermId : "") ||
      (runtimeState.activeTermId && termsList.some((t) => t.id === runtimeState.activeTermId)
        ? runtimeState.activeTermId
        : "") ||
      termsList.find((t) => t.current)?.id ||
      termsList[0]?.id ||
      "";

    if (chosenTermId) {
      runtimeState.activeTermId = chosenTermId;
    }

    if (!chosenTermId) {
      return {
        terms,
        hasTerm: false,
        activeTerm: emptyTermSummary(),
        periods: [],
        entries: [],
        subjects,
        presets,
        selectedWeekday,
        selectedWeekdayLabel: weekdayLabelJa(selectedWeekday),
        dayEntries: [],
        error: "",
      };
    }

    const termDetailRes = await callAuthedUnary(store, TimetableService.method.getTerm, {
      termId: chosenTermId,
    });
    const termObj = termDetailRes.term ?? termsList.find((t) => t.id === chosenTermId);
    const activeTerm = termObj ? mapTermSummary(termObj) : emptyTermSummary();
    const periods = (termObj?.layout?.periods ?? [])
      .map(mapPeriodItem)
      .sort((a, b) => a.number - b.number);
    const periodMap = new Map<number, SchoolPeriodItem>();
    for (const p of periods) periodMap.set(p.number, p);

    const entries = (termDetailRes.entries ?? [])
      .map((e) => mapTimetableEntry(e, periodMap))
      .sort((a, b) => a.weekday - b.weekday || a.period - b.period);

    const dayEntries = entries
      .filter((e) => e.weekday === selectedWeekday)
      .sort((a, b) => a.period - b.period || a.weekPattern.localeCompare(b.weekPattern));

    return {
      terms,
      hasTerm: Boolean(activeTerm.id),
      activeTerm,
      periods,
      entries,
      subjects,
      presets,
      selectedWeekday,
      selectedWeekdayLabel: weekdayLabelJa(selectedWeekday),
      dayEntries,
      error: "",
    };
  } catch (error) {
    return emptyTimetableData(selectedWeekday, schoolErrorMessage(error));
  }
}

/** Creates a term with a layout preset via TimetableService.CreateTerm. */
export async function schoolCreateDefaultTerm(
  args: [string?, string?, string?, string?, boolean?, boolean?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [
    rawName = "",
    rawStart = "",
    rawEnd = "",
    rawPreset = "high_school_6",
    alternatingWeeks = false,
    includeSaturday = false,
  ] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  syncRuntimeAccount(store);

  const name = rawName.trim() || "2026年度 前期";
  if (name.length > 40) return failAction("学期名は40文字以内で入力してください。");
  const startDate = rawStart.trim() || "2026-04-01";
  const endDate = rawEnd.trim() || "2026-09-30";
  if (!parseYmdParts(startDate) || !parseYmdParts(endDate)) {
    return failAction("開始日・終了日は YYYY-MM-DD 形式で入力してください。");
  }
  const weekdays = [
    Weekday.MONDAY,
    Weekday.TUESDAY,
    Weekday.WEDNESDAY,
    Weekday.THURSDAY,
    Weekday.FRIDAY,
    ...(includeSaturday ? [Weekday.SATURDAY] : []),
  ];

  try {
    const res = await callAuthedUnary(store, TimetableService.method.createTerm, {
      name,
      startDate,
      endDate,
      layout: {
        preset: parseLayoutPreset(rawPreset),
        periods: [],
        weekdays,
      },
      alternatingWeeks: Boolean(alternatingWeeks),
      weekADate: alternatingWeeks ? startDate : "",
      observePublicHolidays: true,
      audience: TimetableAudience.NOBODY,
      sharedWithUserIds: [],
      current: true,
    });
    const createdId = res.term?.id ?? "";
    if (createdId) runtimeState.activeTermId = createdId;
    return okAction(`学期「${res.term?.name || name}」を作成しました。`, createdId);
  } catch (error) {
    return errAction(error);
  }
}

/** Updates term name, Saturday classes, and sharing audience via TimetableService.UpdateTerm. */
export async function schoolUpdateTermSettings(
  args: [string?, string?, string?, boolean?, boolean?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawTermId = "", rawName = "", rawAudience = "", includeSaturday = false, isMinor = false] =
    args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  const termId = rawTermId.trim() || runtimeState.activeTermId;
  if (!termId) return failAction("更新する学期が見つかりません。");

  const name = rawName.trim();
  if (name && name.length > 40) return failAction("学期名は40文字以内で入力してください。");

  let audience = rawAudience ? parseTimetableAudience(rawAudience) : TimetableAudience.UNSPECIFIED;
  if (isMinor && audience === TimetableAudience.FRIENDS) {
    // Allow friends sharing for minors while reminding privacy; never broaden beyond friends.
    audience = TimetableAudience.FRIENDS;
  }

  try {
    const currentTerm = await callAuthedUnary(store, TimetableService.method.getTerm, { termId });
    const prevLayout = currentTerm.term?.layout;
    const weekdays = [
      Weekday.MONDAY,
      Weekday.TUESDAY,
      Weekday.WEDNESDAY,
      Weekday.THURSDAY,
      Weekday.FRIDAY,
      ...(includeSaturday ? [Weekday.SATURDAY] : []),
    ];

    const res = await callAuthedUnary(store, TimetableService.method.updateTerm, {
      termId,
      ...(name ? { name } : {}),
      ...(prevLayout
        ? {
            layout: {
              preset: prevLayout.preset,
              periods: prevLayout.periods,
              weekdays,
            },
          }
        : {}),
      audience,
      current: true,
    });
    return okAction(
      `学期「${res.term?.name || name || "時間割"}」の設定を更新しました。`,
      res.term?.id ?? termId,
    );
  } catch (error) {
    return errAction(error);
  }
}

/** Creates a subject via TimetableService.CreateSubject. */
export async function schoolCreateSubject(
  args: [string?, string?, string?, string?, string?, string?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [
    rawName = "",
    rawShortName = "",
    rawColor = "",
    rawEmoji = "",
    rawTeacher = "",
    rawRoom = "",
  ] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  syncRuntimeAccount(store);

  const name = rawName.trim();
  if (!name || name.length > MAX_SUBJECT_NAME_LEN) {
    return failAction("教科名は1〜40文字で入力してください。");
  }

  try {
    const res = await callAuthedUnary(store, TimetableService.method.createSubject, {
      name,
      shortName: rawShortName.trim().slice(0, 8),
      color: rawColor.trim(),
      emoji: rawEmoji.trim() || "📘",
      teacher: rawTeacher.trim().slice(0, 40),
      room: rawRoom.trim().slice(0, 40),
    });
    if (res.subject) {
      runtimeState.cachedSubjects = [...runtimeState.cachedSubjects, res.subject];
    }
    return okAction(`教科「${res.subject?.name || name}」を追加しました。`, res.subject?.id ?? "");
  } catch (error) {
    return errAction(error);
  }
}

/** Deletes or archives a subject via TimetableService.DeleteSubject. */
export async function schoolDeleteSubject(
  args: [string?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawSubjectId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  const subjectId = rawSubjectId.trim();
  if (!subjectId) return failAction("教科IDが指定されていません。");

  try {
    const res = await callAuthedUnary(store, TimetableService.method.deleteSubject, { subjectId });
    runtimeState.cachedSubjects = runtimeState.cachedSubjects.filter((s) => s.id !== subjectId);
    return okAction(
      res.archived ? "使用履歴があるため教科を非表示にしました。" : "教科を削除しました。",
      subjectId,
    );
  } catch (error) {
    return errAction(error);
  }
}

/** Adds or updates a class period slot via TimetableService.PutTimetableEntries. */
export async function schoolPutTimetablePeriod(
  args: [string?, number?, string?, string?, string?, string?, string?, string?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [
    rawTermId = "",
    rawWeekday = 1,
    rawPeriodStr = "1",
    rawWeekPattern = "every",
    rawSubjectId = "",
    rawTeacher = "",
    rawRoom = "",
    rawMemo = "",
  ] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  syncRuntimeAccount(store);

  const termId = rawTermId.trim() || runtimeState.activeTermId;
  if (!termId) return failAction("先に学期を作成してください。");
  const weekdayNum = Math.trunc(Number(rawWeekday));
  if (!Number.isFinite(weekdayNum) || weekdayNum < 1 || weekdayNum > 7) {
    return failAction("曜日を正しく選んでください。");
  }
  const periodNum = Math.trunc(Number(rawPeriodStr.trim()));
  if (!Number.isFinite(periodNum) || periodNum < 1 || periodNum > 12) {
    return failAction("コマ番号は1〜12で入力してください。");
  }
  const subjectId = rawSubjectId.trim();
  if (!subjectId) return failAction("教科を選んでください。");

  try {
    const res = await callAuthedUnary(store, TimetableService.method.putTimetableEntries, {
      termId,
      entries: [
        {
          weekday: weekdayNum as Weekday,
          period: periodNum,
          weekPattern: parseWeekPattern(rawWeekPattern),
          subjectId,
          teacher: rawTeacher.trim().slice(0, 40),
          room: rawRoom.trim().slice(0, 40),
          color: "",
          memo: rawMemo.trim().slice(0, MAX_TEXT_MEMO_LEN),
        },
      ],
    });
    const saved = res.entries[0];
    return okAction(
      `${weekdayShortJa(weekdayNum)}曜 ${periodNum}限に授業を登録しました。`,
      saved?.id ?? "",
    );
  } catch (error) {
    return errAction(error);
  }
}

/** Deletes a timetable period entry via TimetableService.DeleteTimetableEntries. */
export async function schoolDeleteTimetablePeriod(
  args: [string?, string?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawTermId = "", rawEntryId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  const termId = rawTermId.trim() || runtimeState.activeTermId;
  const entryId = rawEntryId.trim();
  if (!termId || !entryId) return failAction("削除する授業コマが指定されていません。");

  try {
    await callAuthedUnary(store, TimetableService.method.deleteTimetableEntries, {
      termId,
      entryIds: [entryId],
    });
    return okAction("時間割のコマを削除しました。", entryId);
  } catch (error) {
    return errAction(error);
  }
}

function parseAssignmentFilter(raw: string): AssignmentFilter {
  switch (raw.trim().toLowerCase()) {
    case "done":
      return AssignmentFilter.DONE;
    case "all":
      return AssignmentFilter.ALL;
    default:
      return AssignmentFilter.OPEN;
  }
}

function parseStatsPeriod(raw: string): StatsPeriod {
  switch (raw.trim().toLowerCase()) {
    case "day":
      return StatsPeriod.DAY;
    case "month":
      return StatsPeriod.MONTH;
    default:
      return StatsPeriod.WEEK;
  }
}

/** Loads Study logs, timer, assignments, exams, and studying friends. */
export async function schoolLoadStudy(
  args: [number?, string?, string?, boolean?] | [],
  store: Store,
): Promise<SchoolStudyData> {
  const [authGen = 0, rawAssignFilter = "open", rawSummaryPeriod = "week", isMinor = false] =
    args ?? [];
  if (authGen <= 0) return emptyStudyData();
  const ctx = activeAuthContext(store);
  if (!ctx) return emptyStudyData("ログインが必要です。");
  syncRuntimeAccount(store);

  try {
    const [
      progressRes,
      currentSessRes,
      sessionsRes,
      summaryRes,
      friendsRes,
      subjectsRes,
      assignmentsRes,
      examsRes,
    ] = await Promise.allSettled([
      callAuthedUnary(store, StudyService.method.getStudyProgress, {}),
      callAuthedUnary(store, StudyService.method.getCurrentStudySession, {}),
      callAuthedUnary(store, StudyService.method.listStudySessions, {
        page: { limit: 30, cursor: "" },
        subjectId: "",
        fromDate: "",
        toDate: "",
      }),
      callAuthedUnary(store, StudyService.method.getStudySummary, {
        period: parseStatsPeriod(rawSummaryPeriod),
        anchorDate: "",
      }),
      callAuthedUnary(store, StudyService.method.listStudyingFriends, {}),
      callAuthedUnary(store, TimetableService.method.listSubjects, { includeArchived: false }),
      callAuthedUnary(store, AssignmentService.method.listAssignments, {
        filter: parseAssignmentFilter(rawAssignFilter),
        subjectId: "",
        page: { limit: 40, cursor: "" },
      }),
      callAuthedUnary(store, ExamService.method.listExams, {}),
    ]);

    const progressVal = unwrapSettled(progressRes);
    const currentSessVal = unwrapSettled(currentSessRes);
    const sessionsVal = unwrapSettled(sessionsRes);
    const summaryVal = unwrapSettled(summaryRes);
    const friendsVal = unwrapSettled(friendsRes);
    const subjectsVal = unwrapSettled(subjectsRes);
    const assignmentsVal = unwrapSettled(assignmentsRes);
    const examsVal = unwrapSettled(examsRes);

    const coreAllFailed =
      !progressVal && !sessionsVal && !assignmentsVal && !examsVal && !subjectsVal;
    if (coreAllFailed) {
      const firstErr = [progressRes, sessionsRes, assignmentsRes, examsRes].find(
        (r): r is PromiseRejectedResult => r.status === "rejected",
      );
      return emptyStudyData(
        firstErr ? schoolErrorMessage(firstErr.reason) : "読み込みに失敗しました。",
      );
    }

    const progress = progressVal?.progress;
    const activeSess = currentSessVal?.session;
    const hasActiveSession = Boolean(activeSess?.id && activeSess.state !== SessionState.ENDED);
    const sessions = (sessionsVal?.sessions ?? [])
      .filter(
        (s) => s.id && s.state === SessionState.ENDED && !runtimeState.deletedSessionIds.has(s.id),
      )
      .map((s) => mapStudySession(s, DEFAULT_TIME_ZONE));

    const subjects = (subjectsVal?.subjects ?? []).filter((s) => !s.archived).map(mapSubjectItem);
    const studyingFriends = (friendsVal?.friends ?? [])
      .filter((f) => isUserAllowed(f.user, ctx.accountId, isMinor))
      .map(mapStudyingFriend);
    const assignments = (assignmentsVal?.assignments ?? [])
      .filter((a) => a.id && !runtimeState.deletedAssignmentIds.has(a.id))
      .map((a) => mapAssignment(a, DEFAULT_TIME_ZONE));
    const exams = (examsVal?.exams ?? [])
      .filter((e) => e.id && !runtimeState.deletedExamIds.has(e.id))
      .map(mapExam);

    const summaryTotalSec = safeInt(summaryVal?.totalSeconds);
    const prevSec = safeInt(summaryVal?.previousTotalSeconds);
    const diffSec = summaryTotalSec - prevSec;
    const summaryDiffLabel =
      prevSec > 0 || summaryTotalSec > 0
        ? diffSec >= 0
          ? `前期より +${formatDurationJa(diffSec)}`
          : `前期より -${formatDurationJa(Math.abs(diffSec))}`
        : "";

    return {
      todayDate: progress?.date ?? "",
      todayStudiedLabel: formatDurationJa(safeInt(progress?.todaySeconds)),
      weekStudiedLabel: formatDurationJa(safeInt(progress?.weekSeconds)),
      totalStudiedLabel: formatDurationJa(safeInt(progress?.totalSeconds)),
      goalMinutes: safeInt(progress?.goalMinutes),
      goalReached: Boolean(progress?.goalReached),
      streakDays: safeInt(progress?.streakDays),
      longestStreakDays: safeInt(progress?.longestStreakDays),
      hasActiveSession,
      activeSession: activeSess
        ? mapStudySession(activeSess, DEFAULT_TIME_ZONE)
        : emptyStudySession(),
      sessions,
      subjects,
      studyingFriends,
      assignments,
      openAssignmentsCount: safeInt(assignmentsVal?.openCount),
      overdueAssignmentsCount: safeInt(assignmentsVal?.overdueCount),
      exams,
      summaryTotalLabel: formatDurationJa(summaryTotalSec),
      summaryDiffLabel,
      error: "",
    };
  } catch (error) {
    return emptyStudyData(schoolErrorMessage(error));
  }
}

/** Starts a solo study timer session via StudyService.StartStudySession. */
export async function schoolStartStudyTimer(
  args: [string?, string?, string?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawMode = "pomodoro", rawSubjectId = "", rawMemo = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");

  try {
    const res = await callAuthedUnary(store, StudyService.method.startStudySession, {
      mode: parseStudyMode(rawMode),
      subjectId: rawSubjectId.trim(),
      memo: rawMemo.trim().slice(0, MAX_TEXT_MEMO_LEN),
    });
    return okAction("勉強タイマーをスタートしました！", res.session?.id ?? "");
  } catch (error) {
    return errAction(error);
  }
}

/** Controls active study timer (pause / resume / stop / skip) via StudyService. */
export async function schoolControlStudyTimer(
  args: [string?, string?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawAction = "stop", rawMemo = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  const action = rawAction.trim().toLowerCase();

  try {
    if (action === "pause") {
      await callAuthedUnary(store, StudyService.method.pauseStudySession, {});
      return okAction("タイマーを一時停止しました。");
    }
    if (action === "resume") {
      await callAuthedUnary(store, StudyService.method.resumeStudySession, {});
      return okAction("タイマーを再開しました。");
    }
    if (action === "skip") {
      await callAuthedUnary(store, StudyService.method.skipStudyPhase, {});
      return okAction("次のフェーズへ進みました。");
    }
    const memo = rawMemo.trim();
    const res = await callAuthedUnary(store, StudyService.method.stopStudySession, {
      ...(memo ? { memo: memo.slice(0, MAX_TEXT_MEMO_LEN) } : {}),
    });
    const sec = safeInt(res.session?.studiedSeconds);
    return okAction(`${formatDurationJa(sec)} 勉強しました！お疲れさま！`, res.session?.id ?? "");
  } catch (error) {
    return errAction(error);
  }
}

/** Logs a past study session manually via StudyService.LogStudySession. */
export async function schoolLogStudySession(
  args: [string?, string?, string?, string?, string?, number?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawDate = "", rawStart = "", rawEnd = "", rawSubjectId = "", rawMemo = "", nowMs = 0] =
    args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");

  let startMs: number | null = null;
  let endMs: number | null = null;
  const trimmedStart = rawStart.trim();
  const trimmedEnd = rawEnd.trim();
  const trimmedDate = rawDate.trim();

  if (trimmedDate && trimmedStart && trimmedEnd) {
    startMs = localDateTimeToEpochMs(trimmedDate, trimmedStart, DEFAULT_TIME_ZONE);
    endMs = localDateTimeToEpochMs(trimmedDate, trimmedEnd, DEFAULT_TIME_ZONE);
  } else if (/^\d+$/.test(trimmedEnd) && nowMs > 0) {
    const minutes = Math.trunc(Number(trimmedEnd));
    if (minutes >= 1 && minutes <= 24 * 60) {
      endMs = Math.floor(nowMs) - 5000;
      startMs = endMs - minutes * 60_000;
    }
  } else if (nowMs > 0 && !trimmedDate && !trimmedStart && !trimmedEnd) {
    // Default quick-log: 30 minutes ending right before nowMs
    endMs = Math.floor(nowMs) - 5000;
    startMs = endMs - 30 * 60_000;
  }

  if (startMs === null || endMs === null) {
    return failAction("日付 (YYYY-MM-DD) と開始・終了時刻 (HH:MM) を入力してください。");
  }
  if (endMs <= startMs) {
    return failAction("終了時刻は開始時刻より後にしてください。");
  }
  if (endMs - startMs < 60_000 || endMs - startMs > 24 * 3600_000) {
    return failAction("記録時間は1分以上24時間以内で指定してください。");
  }

  try {
    const res = await callAuthedUnary(store, StudyService.method.logStudySession, {
      startedAt: epochMsToTimestamp(startMs),
      endedAt: epochMsToTimestamp(endMs),
      subjectId: rawSubjectId.trim(),
      memo: rawMemo.trim().slice(0, MAX_TEXT_MEMO_LEN),
    });
    const sec = safeInt(res.session?.studiedSeconds) || Math.floor((endMs - startMs) / 1000);
    return okAction(`${formatDurationJa(sec)}の勉強を記録しました！`, res.session?.id ?? "");
  } catch (error) {
    return errAction(error);
  }
}

/** Deletes a finished study session via StudyService.DeleteStudySession. */
export async function schoolDeleteStudySession(
  args: [string?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawSessionId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  const sessionId = rawSessionId.trim();
  if (!sessionId) return failAction("記録IDが指定されていません。");

  try {
    await callAuthedUnary(store, StudyService.method.deleteStudySession, { sessionId });
    runtimeState.deletedSessionIds.add(sessionId);
    return okAction("勉強記録を削除しました。", sessionId);
  } catch (error) {
    return errAction(error);
  }
}

/** Sends a cheer ("がんばれ!") to a studying friend via StudyService.CheerStudy. */
export async function schoolCheerFriend(
  args: [string?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawUserId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  const userId = rawUserId.trim();
  if (!userId) return failAction("送信先のユーザーを指定してください。");

  try {
    await callAuthedUnary(store, StudyService.method.cheerStudy, { userId });
    return okAction("「がんばれ!」を送りました！", userId);
  } catch (error) {
    return errAction(error);
  }
}

/** Creates an assignment via AssignmentService.CreateAssignment. */
export async function schoolCreateAssignment(
  args: [string?, string?, string?, string?, string?, boolean?, number?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [
    rawTitle = "",
    rawSubjectId = "",
    rawDueDate = "",
    rawDueTime = "23:59",
    rawMemo = "",
    remind = true,
    nowMs = 0,
  ] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");

  const title = rawTitle.trim();
  if (!title || title.length > MAX_ASSIGNMENT_TITLE_LEN) {
    return failAction("課題タイトルは1〜80文字で入力してください。");
  }

  let dueDate = rawDueDate.trim();
  if (!dueDate && nowMs > 0) {
    dueDate = formatEpochInZone(nowMs + 86_400_000, DEFAULT_TIME_ZONE).slice(0, 10);
  }
  const dueTime = rawDueTime.trim() || "23:59";
  const dueMs = localDateTimeToEpochMs(dueDate, dueTime, DEFAULT_TIME_ZONE);
  if (!dueMs) {
    return failAction("しめきり日 (YYYY-MM-DD) と時刻 (HH:MM) を正しく入力してください。");
  }

  try {
    const res = await callAuthedUnary(store, AssignmentService.method.createAssignment, {
      title,
      subjectId: rawSubjectId.trim(),
      dueAt: epochMsToTimestamp(dueMs),
      memo: rawMemo.trim().slice(0, MAX_TEXT_MEMO_LEN),
      remind: Boolean(remind),
    });
    return okAction(
      `課題「${res.assignment?.title || title}」を追加しました。`,
      res.assignment?.id ?? "",
    );
  } catch (error) {
    return errAction(error);
  }
}

/** Toggles assignment completion via AssignmentService.UpdateAssignment. */
export async function schoolToggleAssignment(
  args: [string?, boolean?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawAssignmentId = "", nextDone = true] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  const assignmentId = rawAssignmentId.trim();
  if (!assignmentId) return failAction("課題IDが指定されていません。");

  try {
    await callAuthedUnary(store, AssignmentService.method.updateAssignment, {
      assignmentId,
      done: Boolean(nextDone),
    });
    return okAction(
      nextDone ? "課題を完了にしました！おつかれさま！" : "課題を未完了にもどしました。",
      assignmentId,
    );
  } catch (error) {
    return errAction(error);
  }
}

/** Deletes an assignment via AssignmentService.DeleteAssignment. */
export async function schoolDeleteAssignment(
  args: [string?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawAssignmentId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  const assignmentId = rawAssignmentId.trim();
  if (!assignmentId) return failAction("課題IDが指定されていません。");

  try {
    await callAuthedUnary(store, AssignmentService.method.deleteAssignment, { assignmentId });
    runtimeState.deletedAssignmentIds.add(assignmentId);
    return okAction("課題を削除しました。", assignmentId);
  } catch (error) {
    return errAction(error);
  }
}

/** Creates an exam period via ExamService.CreateExam. */
export async function schoolCreateExam(
  args: [string?, string?, string?, boolean?, string?, boolean?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [
    rawName = "",
    rawStartDate = "",
    rawEndDate = "",
    showOnProfile = false,
    rawMemo = "",
    isMinor = false,
  ] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");

  const name = rawName.trim();
  if (!name || name.length > MAX_EXAM_NAME_LEN) {
    return failAction("テスト名は1〜40文字で入力してください。");
  }
  const startDate = rawStartDate.trim();
  const endDate = rawEndDate.trim() || startDate;
  if (!parseYmdParts(startDate) || !parseYmdParts(endDate)) {
    return failAction("開始日・終了日は YYYY-MM-DD 形式で入力してください。");
  }

  // Minors default to keeping exam schedule private unless explicitly shared with friends.
  const effectiveShowOnProfile = isMinor ? false : Boolean(showOnProfile);

  try {
    const res = await callAuthedUnary(store, ExamService.method.createExam, {
      name,
      startDate,
      endDate,
      showOnProfile: effectiveShowOnProfile,
      memo: rawMemo.trim().slice(0, MAX_TEXT_MEMO_LEN),
    });
    return okAction(`テスト「${res.exam?.name || name}」を追加しました。`, res.exam?.id ?? "");
  } catch (error) {
    return errAction(error);
  }
}

/** Deletes an exam via ExamService.DeleteExam. */
export async function schoolDeleteExam(
  args: [string?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawExamId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  const examId = rawExamId.trim();
  if (!examId) return failAction("テストIDが指定されていません。");

  try {
    await callAuthedUnary(store, ExamService.method.deleteExam, { examId });
    runtimeState.deletedExamIds.add(examId);
    return okAction("テストを削除しました。", examId);
  } catch (error) {
    return errAction(error);
  }
}

/** Adds or updates a subject & scope inside an exam via ExamService.PutExamSubject. */
export async function schoolPutExamSubject(
  args: [string?, string?, string?, string?, string?, string?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [
    rawExamId = "",
    rawExamSubjectId = "",
    rawSubjectId = "",
    rawDate = "",
    rawPeriod = "1",
    rawScope = "",
  ] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  const examId = rawExamId.trim();
  const subjectId = rawSubjectId.trim();
  if (!examId || !subjectId) return failAction("テストと教科を選んでください。");
  const date = rawDate.trim();
  if (date && !parseYmdParts(date)) {
    return failAction("テスト日は YYYY-MM-DD 形式で入力してください。");
  }
  const periodNum = rawPeriod.trim() ? Math.trunc(Number(rawPeriod.trim())) : 0;
  if (!Number.isFinite(periodNum) || periodNum < 0 || periodNum > 12) {
    return failAction("コマ番号は1〜12で入力してください。");
  }

  try {
    const res = await callAuthedUnary(store, ExamService.method.putExamSubject, {
      examId,
      examSubjectId: rawExamSubjectId.trim(),
      subjectId,
      date,
      period: periodNum,
      scope: rawScope.trim().slice(0, MAX_TEXT_MEMO_LEN),
    });
    return okAction("テスト教科と範囲を保存しました。", res.examSubject?.id ?? "");
  } catch (error) {
    return errAction(error);
  }
}

/** Records private exam score/average/rank for an exam subject via ExamService.SetExamResult. */
export async function schoolSetExamResult(
  args: [string?, string?, string?, string?, string?, string?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [
    rawExamSubjectId = "",
    rawScore = "",
    rawMaxScore = "100",
    rawAverage = "",
    rawRank = "",
    rawMemo = "",
  ] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  const examSubjectId = rawExamSubjectId.trim();
  if (!examSubjectId) return failAction("テスト教科が指定されていません。");

  const scoreVal = rawScore.trim() !== "" ? Math.trunc(Number(rawScore.trim())) : undefined;
  const maxVal = rawMaxScore.trim() !== "" ? Math.trunc(Number(rawMaxScore.trim())) : 100;
  const avgVal = rawAverage.trim() !== "" ? Number(rawAverage.trim()) : undefined;
  const rankVal = rawRank.trim() !== "" ? Math.trunc(Number(rawRank.trim())) : undefined;

  if (scoreVal !== undefined && (!Number.isFinite(scoreVal) || scoreVal < 0)) {
    return failAction("点数は0以上の整数で入力してください。");
  }
  if (!Number.isFinite(maxVal) || maxVal <= 0) {
    return failAction("満点は1以上の整数で入力してください。");
  }
  if (avgVal !== undefined && (!Number.isFinite(avgVal) || avgVal < 0)) {
    return failAction("平均点を正しく入力してください。");
  }
  if (rankVal !== undefined && (!Number.isFinite(rankVal) || rankVal < 1)) {
    return failAction("順位は1以上の整数で入力してください。");
  }

  try {
    await callAuthedUnary(store, ExamService.method.setExamResult, {
      examSubjectId,
      result: {
        ...(scoreVal !== undefined ? { score: scoreVal } : {}),
        maxScore: maxVal,
        ...(avgVal !== undefined ? { average: avgVal } : {}),
        ...(rankVal !== undefined ? { rank: rankVal } : {}),
        memo: rawMemo.trim().slice(0, MAX_TEXT_MEMO_LEN),
      },
    });
    return okAction("テスト結果を保存しました（自分だけに見えます）。", examSubjectId);
  } catch (error) {
    return errAction(error);
  }
}

/** Loads campus profile, school search/communities, classmate timetables, settings, and study rooms. */
export async function schoolLoadCampus(
  args: [number?, string?, boolean?] | [],
  store: Store,
): Promise<SchoolCampusData> {
  const [authGen = 0, rawSearchQuery = "", isMinor = false] = args ?? [];
  const searchQuery = rawSearchQuery.trim();
  if (authGen <= 0) return emptyCampusData(searchQuery, isMinor);
  const ctx = activeAuthContext(store);
  if (!ctx) return emptyCampusData(searchQuery, isMinor, "ログインが必要です。");
  syncRuntimeAccount(store);

  try {
    const [
      settingsRes,
      friendTtRes,
      subjectsRes,
      myRoomsRes,
      friendRoomsRes,
      publicRoomsRes,
      meRes,
      schoolCommRes,
      directoryRes,
    ] = await Promise.allSettled([
      callAuthedUnary(store, SchoolService.method.getSchoolSettings, {}),
      callAuthedUnary(store, TimetableService.method.listFriendTimetables, {
        page: { limit: 30, cursor: "" },
      }),
      callAuthedUnary(store, TimetableService.method.listSubjects, { includeArchived: false }),
      callAuthedUnary(store, StudyRoomService.method.listStudyRooms, {
        scope: RoomScope.MINE,
        page: { limit: 10, cursor: "" },
      }),
      callAuthedUnary(store, StudyRoomService.method.listStudyRooms, {
        scope: RoomScope.FRIENDS,
        page: { limit: 20, cursor: "" },
      }),
      isMinor
        ? Promise.resolve(null)
        : callAuthedUnary(store, StudyRoomService.method.listStudyRooms, {
            scope: RoomScope.PUBLIC,
            page: { limit: 20, cursor: "" },
          }),
      callAuthedUnary(store, AccountService.method.getMe, {}),
      callAuthedUnary(store, CommunityDiscoveryService.method.listSchoolCommunities, {
        page: { limit: 20, cursor: "" },
      }),
      callAuthedUnary(store, CommunityDiscoveryService.method.listDirectory, {
        category: searchQuery ? CommunityCategory.UNSPECIFIED : CommunityCategory.SCHOOL,
        tag: "",
        language: "",
        query: searchQuery.slice(0, 64),
        sort: DirectorySort.MEMBERS,
        page: { limit: 20, cursor: "" },
      }),
    ]);

    const settingsVal = unwrapSettled(settingsRes);
    const friendTtVal = unwrapSettled(friendTtRes);
    const subjectsVal = unwrapSettled(subjectsRes);
    const myRoomsVal = unwrapSettled(myRoomsRes);
    const friendRoomsVal = unwrapSettled(friendRoomsRes);
    const publicRoomsVal = unwrapSettled(publicRoomsRes);
    const meVal = unwrapSettled(meRes);
    const schoolCommVal = unwrapSettled(schoolCommRes);
    const directoryVal = unwrapSettled(directoryRes);

    const coreAllFailed =
      !settingsVal && !friendTtVal && !myRoomsVal && !friendRoomsVal && !subjectsVal;
    if (coreAllFailed) {
      const firstErr = [settingsRes, myRoomsRes, friendRoomsRes].find(
        (r): r is PromiseRejectedResult => r.status === "rejected",
      );
      return emptyCampusData(
        searchQuery,
        isMinor,
        firstErr ? schoolErrorMessage(firstErr.reason) : "キャンパス情報の読み込みに失敗しました。",
      );
    }

    const mySchoolName = meVal?.me?.schoolName || schoolCommVal?.schoolName || "";
    const settings = mapSettings(settingsVal?.settings);

    const filterSafeCommunity = (c: Community): boolean => {
      if (isMinor) {
        if (isCommunityAdultFlagged(c)) return false;
        if (c.visibility === CommunityVisibility.HIDDEN) return false;
      }
      return true;
    };

    const mySchoolCommunities = (schoolCommVal?.communities ?? [])
      .filter(filterSafeCommunity)
      .map(mapCampusCommunity);

    const qLower = searchQuery.toLowerCase();
    const searchCommunities = (directoryVal?.communities ?? [])
      .filter(filterSafeCommunity)
      .filter((c) => {
        if (!qLower) {
          return (
            c.category === CommunityCategory.SCHOOL ||
            c.category === CommunityCategory.CLUB ||
            Boolean(c.schoolName)
          );
        }
        return (
          c.category === CommunityCategory.SCHOOL ||
          c.category === CommunityCategory.CLUB ||
          Boolean(c.schoolName) ||
          c.name.toLowerCase().includes(qLower) ||
          c.description.toLowerCase().includes(qLower)
        );
      })
      .map(mapCampusCommunity);

    const classmates: SchoolClassmateItem[] = (friendTtVal?.timetables ?? [])
      .filter((ft) => isUserAllowed(ft.user, ctx.accountId, isMinor))
      .map((ft) => {
        const u = resolveUserLabel(ft.user, "クラスメイト");
        const cur = ft.now?.current;
        const nxt = ft.now?.next;
        const active = cur?.subject ? cur : nxt?.subject ? nxt : undefined;
        const nowStatus = cur?.subject ? "current" : nxt?.subject ? "next" : "none";
        return {
          userId: u.userId,
          handle: isMinor ? "" : u.handle,
          displayName: u.displayName,
          termName: ft.term?.name ?? "",
          nowStatus,
          nowLabel:
            nowStatus === "current"
              ? "授業中"
              : nowStatus === "next"
                ? "つぎの授業"
                : "いま授業なし",
          subjectName: active?.subject?.name ?? "",
          subjectEmoji: active?.subject?.emoji || "📘",
          timeLabel: active
            ? `${formatClockMinute(safeInt(active.startMinute))}〜${formatClockMinute(safeInt(active.endMinute))}`
            : "",
        };
      });

    const myRooms = (myRoomsVal?.rooms ?? [])
      .filter((r) => r.id && !runtimeState.closedRoomIds.has(r.id))
      .map((r) => mapRoomSummary(r, ctx.accountId));
    const myIds = new Set(myRooms.map((r) => r.id));

    const friendRooms = (friendRoomsVal?.rooms ?? [])
      .filter((r) => r.id && !myIds.has(r.id) && !runtimeState.closedRoomIds.has(r.id))
      .map((r) => mapRoomSummary(r, ctx.accountId));

    const publicRooms = isMinor
      ? []
      : (publicRoomsVal?.rooms ?? [])
          .filter((r) => r.id && !myIds.has(r.id) && !runtimeState.closedRoomIds.has(r.id))
          .map((r) => mapRoomSummary(r, ctx.accountId));

    const subjects = (subjectsVal?.subjects ?? []).filter((s) => !s.archived).map(mapSubjectItem);

    return {
      mySchoolName,
      settings,
      searchQuery,
      mySchoolCommunities,
      searchCommunities,
      classmates,
      myRooms,
      friendRooms,
      publicRooms,
      subjects,
      minorPublicHidden: isMinor,
      error: "",
    };
  } catch (error) {
    return emptyCampusData(searchQuery, isMinor, schoolErrorMessage(error));
  }
}

/** Updates or clears (leaves) the caller's school name via AccountService.UpdateProfile. */
export async function schoolUpdateMySchool(
  args: [string?, boolean?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawSchoolName = "", isMinor = false] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");

  const schoolName = rawSchoolName.trim();
  if (schoolName.length > MAX_SCHOOL_NAME_LEN || hasControlChars(schoolName)) {
    return failAction("学校名は40文字以内で入力してください。");
  }
  if (isMinor && /[0-9]{1,2}年[0-9]{1,2}組|[0-9]+番/.test(schoolName)) {
    return failAction("未成年保護のため、クラスや出席番号を含めず学校名のみを入力してください。");
  }

  try {
    const res = await callAuthedUnary(store, AccountService.method.updateProfile, {
      schoolName,
    });
    const updated = res.me?.schoolName ?? schoolName;
    return okAction(
      updated ? `学校を「${updated}」に設定しました。` : "学校の登録を解除しました。",
      updated,
    );
  } catch (error) {
    return errAction(error);
  }
}

/** Joins or leaves a school/club community via CommunityService. */
export async function schoolJoinOrLeaveCommunity(
  args: [string?, boolean?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawCommunityId = "", shouldJoin = true] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  const communityId = rawCommunityId.trim();
  if (!communityId) return failAction("コミュニティIDが指定されていません。");

  try {
    if (shouldJoin) {
      const res = await callAuthedUnary(store, CommunityService.method.joinCommunity, {
        communityId,
        inviteCode: "",
        answers: [],
      });
      const isReq = res.status === MembershipStatus.REQUESTED;
      return okAction(
        isReq ? "参加リクエストを送信しました。" : "学校コミュニティに参加しました！",
        communityId,
      );
    }
    await callAuthedUnary(store, CommunityService.method.leaveCommunity, { communityId });
    return okAction("学校コミュニティから退出しました。", communityId);
  } catch (error) {
    return errAction(error);
  }
}

/** Updates SchoolService privacy, study visibility, goal, and reminder settings. */
export async function schoolUpdateSettings(
  args: [string?, string?, boolean?, boolean?, boolean?, string?, boolean?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [
    rawClassSoon = "0",
    rawStudyVisibility = "friends",
    shareStudyActivity = true,
    joinRanking = false,
    assignmentReminders = true,
    rawDailyGoal = "0",
    isMinor = false,
  ] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");

  const classSoonMinutes = rawClassSoon.trim() ? Math.trunc(Number(rawClassSoon.trim())) : 0;
  const dailyGoalMinutes = rawDailyGoal.trim() ? Math.trunc(Number(rawDailyGoal.trim())) : 0;
  if (!Number.isFinite(classSoonMinutes) || classSoonMinutes < 0 || classSoonMinutes > 120) {
    return failAction("授業前通知は0〜120分で指定してください。");
  }
  if (!Number.isFinite(dailyGoalMinutes) || dailyGoalMinutes < 0 || dailyGoalMinutes > 1440) {
    return failAction("1日の目標時間は0〜1440分で指定してください。");
  }

  const studyVisibility =
    rawStudyVisibility.trim().toLowerCase() === "nobody"
      ? StudyVisibility.NOBODY
      : StudyVisibility.FRIENDS;
  const effectiveShareActivity =
    isMinor && studyVisibility === StudyVisibility.NOBODY ? false : Boolean(shareStudyActivity);

  try {
    await callAuthedUnary(store, SchoolService.method.updateSchoolSettings, {
      classSoonMinutes,
      studyVisibility,
      shareStudyActivity: effectiveShareActivity,
      joinRanking: Boolean(joinRanking),
      assignmentReminders: Boolean(assignmentReminders),
      dailyGoalMinutes,
    });
    return okAction("スクール設定を保存しました。");
  } catch (error) {
    return errAction(error);
  }
}

/** Creates a study room via StudyRoomService.CreateStudyRoom (enforces minor safety audience). */
export async function schoolCreateRoom(
  args: [string?, string?, string?, string?, string?, boolean?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [
    rawTitle = "",
    rawAudience = "friends",
    rawMode = "pomodoro",
    rawCap = "",
    rawSubjectId = "",
    isMinor = false,
  ] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");

  const title = rawTitle.trim();
  if (!title || title.length > MAX_ROOM_TITLE_LEN) {
    return failAction("部屋の名前は1〜40文字で入力してください。");
  }

  let memberCap = 0;
  if (rawCap.trim() !== "") {
    memberCap = Math.trunc(Number(rawCap.trim()));
    if (!Number.isFinite(memberCap) || memberCap < 2 || memberCap > 50) {
      return failAction("定員は2〜50人で入力してください。");
    }
  }

  let audience = parseRoomAudience(rawAudience);
  let minorGuarded = false;
  if (isMinor && audience === RoomAudience.PUBLIC) {
    audience = RoomAudience.FRIENDS;
    minorGuarded = true;
  }

  try {
    const res = await callAuthedUnary(store, StudyRoomService.method.createStudyRoom, {
      title,
      audience,
      mode: parseStudyMode(rawMode),
      memberCap,
      subjectId: rawSubjectId.trim(),
      inviteUserIds: [],
    });
    const roomId = res.room?.id ?? "";
    if (res.room) recordRoomMeta(res.room);
    return okAction(
      minorGuarded
        ? "未成年保護のため「ともだち」公開で部屋をつくりました！"
        : `もくもく部屋「${res.room?.title || title}」をつくりました！`,
      roomId,
      roomId ? `/school/rooms/${roomId}` : "",
    );
  } catch (error) {
    return errAction(error);
  }
}

/** Loads study room detail, members, timer state, and available subjects. */
export async function schoolLoadRoomDetail(
  args: [number?, string?, boolean?] | [],
  store: Store,
): Promise<SchoolRoomDetailData> {
  const [authGen = 0, rawRoomId = "", isMinor = false] = args ?? [];
  const roomId = rawRoomId.trim();
  if (authGen <= 0 || !roomId) return emptyRoomDetailData(roomId);
  const ctx = activeAuthContext(store);
  if (!ctx) return emptyRoomDetailData(roomId, "ログインが必要です。");
  syncRuntimeAccount(store);

  try {
    const [roomRes, subjectsRes] = await Promise.allSettled([
      callAuthedUnary(store, StudyRoomService.method.getStudyRoom, { roomId }),
      callAuthedUnary(store, TimetableService.method.listSubjects, { includeArchived: false }),
    ]);

    const roomVal = unwrapSettled(roomRes);
    const subjectsVal = unwrapSettled(subjectsRes);

    if (!roomVal?.room) {
      const msg =
        roomRes.status === "rejected"
          ? schoolErrorMessage(roomRes.reason)
          : "もくもく部屋が見つかりませんでした。";
      return emptyRoomDetailData(roomId, msg);
    }

    const r = roomVal.room;
    const mappedRoom = mapRoomSummary(r, ctx.accountId);
    const members = (r.members ?? [])
      .filter((m) => isUserAllowed(m.user, ctx.accountId, isMinor))
      .map((m) => mapRoomMember(m, ctx.accountId))
      .map((m) => (isMinor && !m.isSelf ? { ...m, handle: "" } : m));

    const selfMember = members.find((m) => m.isSelf);
    const mySubjectName = selfMember?.subjectName ?? "";
    const minorBlocked = Boolean(
      isMinor &&
        r.audience === RoomAudience.PUBLIC &&
        !r.joined &&
        !r.invited &&
        r.host?.id !== ctx.accountId,
    );
    const isFull = mappedRoom.memberCap > 0 && mappedRoom.memberCount >= mappedRoom.memberCap;
    const canJoin = !mappedRoom.joined && !mappedRoom.closed && !minorBlocked && !isFull;
    const canControlTimer = mappedRoom.isHost && !mappedRoom.closed;
    const subjects = (subjectsVal?.subjects ?? []).filter((s) => !s.archived).map(mapSubjectItem);

    return {
      found: true,
      room: mappedRoom,
      members,
      subjects,
      mySubjectName,
      canJoin,
      canControlTimer,
      minorBlocked,
      error: "",
    };
  } catch (error) {
    return emptyRoomDetailData(roomId, schoolErrorMessage(error));
  }
}

/** Joins a study room via StudyRoomService.JoinStudyRoom (blocks uninvited public rooms for minors). */
export async function schoolJoinRoom(
  args: [string?, string?, boolean?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawRoomId = "", rawSubjectId = "", isMinor = false] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  const roomId = rawRoomId.trim();
  if (!roomId) return failAction("部屋IDが指定されていません。");

  const meta = runtimeState.roomMeta.get(roomId);
  if (
    isMinor &&
    meta &&
    meta.audience === RoomAudience.PUBLIC &&
    !meta.joined &&
    !meta.invited &&
    meta.hostId !== ctx.accountId
  ) {
    return failAction("未成年保護のため、全体公開のもくもく部屋には参加できません。");
  }

  try {
    const res = await callAuthedUnary(store, StudyRoomService.method.joinStudyRoom, {
      roomId,
      subjectId: rawSubjectId.trim(),
    });
    if (res.room) recordRoomMeta(res.room);
    return okAction("もくもく部屋に入室しました！", res.room?.id ?? roomId);
  } catch (error) {
    return errAction(error);
  }
}

/** Leaves the current study room via StudyRoomService.LeaveStudyRoom. */
export async function schoolLeaveRoom(
  _args: [] | unknown[],
  store: Store,
): Promise<SchoolActionResult> {
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");

  try {
    const res = await callAuthedUnary(store, StudyRoomService.method.leaveStudyRoom, {});
    const sec = safeInt(res.session?.studiedSeconds);
    return okAction(`部屋を出ました（勉強時間: ${formatDurationJa(sec)}）`);
  } catch (error) {
    return errAction(error);
  }
}

/** Sets or updates the caller's studying subject in the current room. */
export async function schoolSetRoomSubject(
  args: [string?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawSubjectId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");

  try {
    const res = await callAuthedUnary(store, StudyRoomService.method.setStudyRoomSubject, {
      subjectId: rawSubjectId.trim(),
    });
    const name = res.session?.subject?.name || "フリー学習";
    return okAction(`勉強中の教科を「${name}」に更新しました。`, res.session?.id ?? "");
  } catch (error) {
    return errAction(error);
  }
}

/** Controls the shared study room timer (host only). */
export async function schoolControlRoomTimer(
  args: [string?, string?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawRoomId = "", rawAction = "start"] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  const roomId = rawRoomId.trim();
  if (!roomId) return failAction("部屋IDが指定されていません。");

  let action = TimerAction.START;
  let label = "タイマーを開始しました。";
  switch (rawAction.trim().toLowerCase()) {
    case "pause":
      action = TimerAction.PAUSE;
      label = "部屋のタイマーを一時停止しました。";
      break;
    case "resume":
      action = TimerAction.RESUME;
      label = "部屋のタイマーを再開しました。";
      break;
    case "skip":
      action = TimerAction.SKIP;
      label = "次のフェーズへ進みました。";
      break;
    case "reset":
      action = TimerAction.RESET;
      label = "部屋のタイマーをリセットしました。";
      break;
    default:
      action = TimerAction.START;
      label = "部屋のタイマーをスタートしました！";
      break;
  }

  try {
    await callAuthedUnary(store, StudyRoomService.method.controlStudyRoomTimer, {
      roomId,
      action,
    });
    return okAction(label, roomId);
  } catch (error) {
    return errAction(error);
  }
}

/** Sends a fixed reaction inside a study room via StudyRoomService.SendStudyRoomReaction. */
export async function schoolSendRoomReaction(
  args: [string?, string?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawReaction = "cheer", rawToUserId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");

  let reaction = RoomReaction.CHEER;
  let label = "📣 がんばれ!";
  switch (rawReaction.trim().toLowerCase()) {
    case "clap":
      reaction = RoomReaction.CLAP;
      label = "👏 おつかれ!";
      break;
    case "fire":
      reaction = RoomReaction.FIRE;
      label = "🔥 集中!";
      break;
    case "coffee":
      reaction = RoomReaction.COFFEE;
      label = "☕ 休憩しよ";
      break;
    case "wave":
      reaction = RoomReaction.WAVE;
      label = "👋 やっほー";
      break;
    default:
      reaction = RoomReaction.CHEER;
      label = "📣 がんばれ!";
      break;
  }

  try {
    await callAuthedUnary(store, StudyRoomService.method.sendStudyRoomReaction, {
      reaction,
      toUserId: rawToUserId.trim(),
    });
    return okAction(`リアクション「${label}」を送りました！`);
  } catch (error) {
    return errAction(error);
  }
}

/** Updates room title, audience, mode, or member cap (host only; enforces minor safety). */
export async function schoolUpdateRoom(
  args: [string?, string?, string?, string?, string?, boolean?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [
    rawRoomId = "",
    rawTitle = "",
    rawAudience = "",
    rawMode = "",
    rawCap = "",
    isMinor = false,
  ] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  const roomId = rawRoomId.trim();
  if (!roomId) return failAction("部屋IDが指定されていません。");

  const title = rawTitle.trim();
  if (title && title.length > MAX_ROOM_TITLE_LEN) {
    return failAction("部屋の名前は40文字以内で入力してください。");
  }

  let memberCap: number | undefined;
  if (rawCap.trim() !== "") {
    const parsed = Math.trunc(Number(rawCap.trim()));
    if (!Number.isFinite(parsed) || parsed < 2 || parsed > 50) {
      return failAction("定員は2〜50人で指定してください。");
    }
    memberCap = parsed;
  }

  let audience = rawAudience ? parseRoomAudience(rawAudience) : RoomAudience.UNSPECIFIED;
  if (isMinor && audience === RoomAudience.PUBLIC) {
    audience = RoomAudience.FRIENDS;
  }

  const mode = rawMode ? parseStudyMode(rawMode) : StudyMode.UNSPECIFIED;

  try {
    const res = await callAuthedUnary(store, StudyRoomService.method.updateStudyRoom, {
      roomId,
      ...(title ? { title } : {}),
      audience,
      ...(memberCap !== undefined ? { memberCap } : {}),
      mode,
    });
    if (res.room) recordRoomMeta(res.room);
    return okAction("部屋の設定を更新しました。", roomId);
  } catch (error) {
    return errAction(error);
  }
}

/** Closes a study room (host only) via StudyRoomService.CloseStudyRoom. */
export async function schoolCloseRoom(
  args: [string?] | [],
  store: Store,
): Promise<SchoolActionResult> {
  const [rawRoomId = ""] = args ?? [];
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");
  const roomId = rawRoomId.trim();
  if (!roomId) return failAction("部屋IDが指定されていません。");

  try {
    await callAuthedUnary(store, StudyRoomService.method.closeStudyRoom, { roomId });
    runtimeState.closedRoomIds.add(roomId);
    return okAction("もくもく部屋を閉じました。", roomId, "/school/campus");
  } catch (error) {
    return errAction(error);
  }
}

/** Sends a keepalive heartbeat for an active study session or room stay. */
export async function schoolHeartbeat(
  _args: [] | unknown[],
  store: Store,
): Promise<SchoolActionResult> {
  const ctx = activeAuthContext(store);
  if (!ctx) return failAction("ログインが必要です。");

  try {
    const res = await callAuthedUnary(store, StudyService.method.heartbeatStudySession, {});
    const sec = safeInt(res.session?.studiedSeconds);
    return okAction(`勉強時間を同期しました（${formatDurationJa(sec)}）`, res.session?.id ?? "");
  } catch (error) {
    return errAction(error);
  }
}

export const schoolHandlers = {
  schoolLoadHome,
  schoolLoadTimetable,
  schoolCreateDefaultTerm,
  schoolUpdateTermSettings,
  schoolCreateSubject,
  schoolDeleteSubject,
  schoolPutTimetablePeriod,
  schoolDeleteTimetablePeriod,
  schoolLoadStudy,
  schoolStartStudyTimer,
  schoolControlStudyTimer,
  schoolLogStudySession,
  schoolDeleteStudySession,
  schoolCheerFriend,
  schoolCreateAssignment,
  schoolToggleAssignment,
  schoolDeleteAssignment,
  schoolCreateExam,
  schoolDeleteExam,
  schoolPutExamSubject,
  schoolSetExamResult,
  schoolLoadCampus,
  schoolUpdateMySchool,
  schoolJoinOrLeaveCommunity,
  schoolUpdateSettings,
  schoolCreateRoom,
  schoolLoadRoomDetail,
  schoolJoinRoom,
  schoolLeaveRoom,
  schoolSetRoomSubject,
  schoolControlRoomTimer,
  schoolSendRoomReaction,
  schoolUpdateRoom,
  schoolCloseRoom,
  schoolHeartbeat,
} as const;
