import type { Store } from "../../../app.contract.d.ts";
import { ConversationService } from "../../../gen/tokuly/chat/v1/chat_pb.ts";
import type { LocalizedText, UserSummary } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  type Anniversary,
  AnniversaryKind,
  AnniversaryService,
  AnniversaryStatus,
  type Birthday,
  type CalendarEntry,
  CalendarEntryKind,
  CalendarService,
  ChecklistKind,
  type Countdown,
  CountdownSharing,
  FreeAudience,
  FreeService,
  type FreeStatus,
  FreeWindow,
  type Plan,
  PlanListFilter,
  type PlanParticipant,
  PlanRole,
  PlanService,
  PlanStatus,
  type Poll,
  PollAnswer,
  type PollParticipant,
  PollService,
  type PollSlot,
  type PollSlotInput,
  PollStatus,
  Rsvp,
  type SlotAnswer,
} from "../../../gen/tokuly/plans/v1/plans_pb.ts";
import { FriendService } from "../../../gen/tokuly/social/v1/social_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  errReply,
  formatRelativeDate,
  type ReplyShape,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

const DEFAULT_TIME_ZONE = "Asia/Tokyo";

const MAX_PLAN_TITLE = 80;
const MAX_PLAN_DESC = 2000;
const MAX_POLL_TITLE = 80;
const MAX_POLL_DESC = 1000;
const MAX_POLL_SLOTS = 30;
const MAX_FREE_NOTE = 60;
const MAX_FREE_AREA = 40;
const MAX_CHOSEN_FREE = 50;
const MAX_CHECKLIST_TEXT = 100;
const MAX_COUNTDOWN_TITLE = 60;

export interface PlanSummaryItem {
  id: string;
  title: string;
  emoji: string;
  description: string;
  timeLabel: string;
  startDate: string;
  placeName: string;
  placeAddress: string;
  status: string;
  statusLabel: string;
  over: boolean;
  myRole: string;
  myRsvp: string;
  myRsvpLabel: string;
  goingCount: number;
  maybeCount: number;
  declinedCount: number;
  invitedCount: number;
  waitlistedCount: number;
  capacity: number;
  hostUserId: string;
  hostName: string;
  hostHandle: string;
  guestsCanInvite: boolean;
  remindDayBefore: boolean;
  remindMinutesBefore: number;
  checklistCount: number;
  checklistDoneCount: number;
  expenseCount: number;
  commentCount: number;
  pollId: string;
  cancelReason: string;
}

export interface PollSlotItem {
  id: string;
  label: string;
  date: string;
  yesCount: number;
  maybeCount: number;
  noCount: number;
  myAnswer: string;
  myAnswerLabel: string;
  isBest: boolean;
  isFinal: boolean;
}

export interface PollSummaryItem {
  id: string;
  shortId: string;
  routeId: string;
  title: string;
  description: string;
  status: string;
  statusLabel: string;
  creatorId: string;
  creatorName: string;
  creatorHandle: string;
  deadlineLabel: string;
  participantCount: number;
  answeredCount: number;
  bestSlotId: string;
  finalSlotId: string;
  planId: string;
  mine: boolean;
  answeredByMe: boolean;
  openToFriends: boolean;
  slotCount: number;
  bestSlotLabel: string;
}

export interface CountdownItem {
  id: string;
  title: string;
  emoji: string;
  date: string;
  nextDate: string;
  daysLeft: number;
  daysLeftLabel: string;
  repeatsYearly: boolean;
  sharing: string;
  sharingLabel: string;
  ownerId: string;
  ownerName: string;
  ownerHandle: string;
  isMine: boolean;
}

export interface AnniversaryItem {
  id: string;
  kind: string;
  kindLabel: string;
  status: string;
  statusLabel: string;
  title: string;
  emoji: string;
  startDate: string;
  countStartDay: boolean;
  days: number;
  daysLabel: string;
  partnerId: string;
  partnerName: string;
  partnerHandle: string;
  invitedByMe: boolean;
  nextMilestoneLabel: string;
  nextMilestoneDaysLeft: number;
}

export interface BirthdayItem {
  userId: string;
  handle: string;
  displayName: string;
  month: number;
  day: number;
  nextDate: string;
  daysLeft: number;
  daysLeftLabel: string;
}

export interface CalendarEntryItem {
  key: string;
  kind: string;
  kindLabel: string;
  date: string;
  timeLabel: string;
  title: string;
  emoji: string;
  refId: string;
  routePath: string;
  rsvpLabel: string;
  userHandle: string;
  userName: string;
}

export interface PlansOverviewResult {
  planFilter: string;
  plans: PlanSummaryItem[];
  invitedPendingCount: number;
  polls: PollSummaryItem[];
  openPollsWaitingCount: number;
  countdowns: CountdownItem[];
  anniversaries: AnniversaryItem[];
  birthdays: BirthdayItem[];
  shareBirthday: boolean;
  calendarMonth: string;
  prevCalendarMonth: string;
  nextCalendarMonth: string;
  calendarEntries: CalendarEntryItem[];
  calendarSummary: string;
  freeFriendsCount: number;
  myFreeActive: boolean;
  myFreeSummary: string;
  error: string;
}

export interface PlansFriendOption {
  userId: string;
  handle: string;
  displayName: string;
}

export interface PlansFriendsResult {
  friends: PlansFriendOption[];
  error: string;
}

export interface FreeStatusItem {
  id: string;
  userId: string;
  handle: string;
  displayName: string;
  windowKey: string;
  windowLabel: string;
  timeRangeLabel: string;
  note: string;
  areaName: string;
  freeNow: boolean;
  answeredByMe: boolean;
  audienceKey: string;
  audienceLabel: string;
  answerCount: number;
  endsAtMs: number;
  endsAtLabel: string;
}

export interface FreeAnswerItem {
  userId: string;
  handle: string;
  displayName: string;
  message: string;
  createdAtLabel: string;
}

export interface PlansFreeBoardResult {
  hasMine: boolean;
  mine: FreeStatusItem;
  statuses: FreeStatusItem[];
  answers: FreeAnswerItem[];
  friends: PlansFriendOption[];
  error: string;
}

export interface PlansFreeAnswerResult {
  ok: boolean;
  userId: string;
  handle: string;
  displayName: string;
  conversationId: string;
  suggestedPlace: string;
  message: string;
  error: string;
}

export interface PlansOpenChatResult {
  ok: boolean;
  conversationId: string;
  routePath: string;
  error: string;
}

export interface PlanParticipantItem {
  userId: string;
  handle: string;
  displayName: string;
  role: string;
  roleLabel: string;
  rsvp: string;
  rsvpLabel: string;
  comment: string;
  waitlistPosition: number;
}

export interface PlanChecklistItem {
  id: string;
  kind: string;
  kindLabel: string;
  text: string;
  done: boolean;
  claimedByMe: boolean;
}

export interface PollParticipantItem {
  userId: string;
  handle: string;
  displayName: string;
  invited: boolean;
  answered: boolean;
  comment: string;
  answersSummary: string;
}

export interface PlanDetailResult {
  found: boolean;
  itemType: string;
  resolvedId: string;
  plan: PlanSummaryItem;
  participants: PlanParticipantItem[];
  checklist: PlanChecklistItem[];
  poll: PollSummaryItem;
  pollSlots: PollSlotItem[];
  pollParticipants: PollParticipantItem[];
  countdown: CountdownItem;
  anniversary: AnniversaryItem;
  friends: PlansFriendOption[];
  canEdit: boolean;
  canCancelOrDelete: boolean;
  canLeave: boolean;
  canRsvp: boolean;
  error: string;
}

export interface PlansCreateResult {
  ok: boolean;
  itemType: string;
  itemId: string;
  routePath: string;
  message: string;
  error: string;
}

export interface PlansActionResult {
  ok: boolean;
  message: string;
  rsvp: string;
  routePath: string;
  error: string;
}

export interface PlansRuntimeSnapshot {
  accountId: string;
  cachedPlans: number;
  cachedPolls: number;
  deletedPlanIds: string[];
  deletedPollIds: string[];
  deletedCountdownIds: string[];
  endedAnniversaryIds: string[];
}

interface PlansRuntimeState {
  accountId: string;
  planCache: Map<string, Plan>;
  pollCache: Map<string, Poll>;
  deletedPlanIds: Set<string>;
  deletedPollIds: Set<string>;
  deletedCountdownIds: Set<string>;
  endedAnniversaryIds: Set<string>;
}

const runtimeState: PlansRuntimeState = {
  accountId: "",
  planCache: new Map<string, Plan>(),
  pollCache: new Map<string, Poll>(),
  deletedPlanIds: new Set<string>(),
  deletedPollIds: new Set<string>(),
  deletedCountdownIds: new Set<string>(),
  endedAnniversaryIds: new Set<string>(),
};

function resetPlansRuntimeState(): void {
  runtimeState.accountId = "";
  runtimeState.planCache.clear();
  runtimeState.pollCache.clear();
  runtimeState.deletedPlanIds.clear();
  runtimeState.deletedPollIds.clear();
  runtimeState.deletedCountdownIds.clear();
  runtimeState.endedAnniversaryIds.clear();
}

function syncRuntimeAccount(store: Store): string {
  const ctx = activeAuthContext(store);
  const nextAccountId = ctx?.accountId ?? "";
  if (runtimeState.accountId !== nextAccountId) {
    resetPlansRuntimeState();
    runtimeState.accountId = nextAccountId;
  }
  return nextAccountId;
}

registerForget("plans", () => {
  resetPlansRuntimeState();
});

/** Exposed for unit tests to verify session switch / sign-out cleanup via `runForget()`. */
export function getPlansRuntimeSnapshotForTests(): PlansRuntimeSnapshot {
  return {
    accountId: runtimeState.accountId,
    cachedPlans: runtimeState.planCache.size,
    cachedPolls: runtimeState.pollCache.size,
    deletedPlanIds: [...runtimeState.deletedPlanIds].sort(),
    deletedPollIds: [...runtimeState.deletedPollIds].sort(),
    deletedCountdownIds: [...runtimeState.deletedCountdownIds].sort(),
    endedAnniversaryIds: [...runtimeState.endedAnniversaryIds].sort(),
  };
}

const PLANS_ERROR_MESSAGES_JA: Record<string, string> = {
  WINDOW_REQUIRED: "ひまな時間帯を選んでください。",
  WINDOW_INVALID: "指定された時間が正しくありません（過去または範囲外です）。",
  NOTE_TOO_LONG: "ひとことは60文字以内で入力してください。",
  AREA_INVALID: "エリア情報が正しくありません。",
  AREA_NAME_TOO_LONG: "エリア名は40文字以内で入力してください。",
  AUDIENCE_REQUIRED: "公開する相手を選んでください。",
  CHOSEN_REQUIRED: "見せるともだちを1人以上選んでください。",
  TOO_MANY_CHOSEN: "えらべるともだちは50人までです。",
  NOT_FRIENDS: "ともだちではないユーザーが指定されています。",
  FREE_STATUS_NOT_FOUND: "この「ひま」は終了したか、見られなくなっています。",
  CANNOT_ANSWER_SELF: "自分の「ひま」には送れません。",
  MESSAGE_TOO_LONG: "ひとことは100文字以内で入力してください。",
  TOO_MANY_ALERTS: "お知らせを受けとれるのは200人までです。",
  TITLE_REQUIRED: "タイトルを入力してください。",
  TITLE_TOO_LONG: "タイトルが長すぎます。",
  EMOJI_INVALID: "絵文字は1つだけ指定してください。",
  DESCRIPTION_TOO_LONG: "メモが長すぎます。",
  TIME_INVALID: "日時の指定が正しくありません。",
  TIME_ZONE_INVALID: "タイムゾーンが正しくありません。",
  PLACE_INVALID: "場所の入力内容を確認してください。",
  CAPACITY_INVALID: "定員は1〜10,000人で入力してください。",
  REMINDER_INVALID: "リマインダーの設定が正しくありません。",
  CURRENCY_INVALID: "通貨コードが正しくありません。",
  TOO_MANY_PARTICIPANTS: "参加者の人数が上限を超えています。",
  PLAN_NOT_FOUND: "この予定は見つかりませんでした。",
  NOT_A_HOST: "主催者または共同主催者のみ操作できます。",
  NOT_THE_HOST: "この操作は主催者のみ行えます。",
  PLAN_CANCELLED: "この予定はすでに中止されています。",
  PLAN_OVER: "この予定はすでに終了しています。",
  PLAN_CHANGED: "予定が更新されました。もう一度お試しください。",
  CANNOT_INVITE: "この予定では招待する権限がありません。",
  HOST_CANNOT_LEAVE: "主催者は予定から抜けられません（中止するか主催をゆずってください）。",
  HAS_EXPENSES: "割り勘の記録があるため抜けられません。代わりに「行けない」で返事してください。",
  HOST_IS_GOING: "主催者は「行く！」のままだよ",
  RSVP_INVALID: "出欠の選択が正しくありません。",
  COMMENT_TOO_LONG: "ひとことは140文字以内で入力してください。",
  REASON_TOO_LONG: "理由は200文字以内で入力してください。",
  NOT_GOING: "「行く！」で返事した人のみ操作できます。",
  TEXT_REQUIRED: "内容を入力してください。",
  TEXT_TOO_LONG: "100文字以内で入力してください。",
  TOO_MANY_ITEMS: "リストがいっぱいです（100件まで）。",
  SLOTS_REQUIRED: "候補日を1つ以上追加してください。",
  TOO_MANY_SLOTS: "候補日は30件まで追加できます。",
  SLOT_INVALID: "候補の日時を見直してください。",
  POLL_NOT_FOUND: "この日程調整は見つかりませんでした。",
  POLL_CLOSED: "この日程調整はしめきられています。",
  POLL_FINALIZED: "この日程調整はすでに決定済みです。",
  ANSWER_INVALID: "○・△・×から選んでください。",
  DEADLINE_INVALID: "しめきり日は未来の日付を指定してください。",
  COUNTDOWN_NOT_FOUND: "このカウントダウンは見つかりませんでした。",
  TOO_MANY_PINNED: "プロフィールにピン留めできるのは3つまでです。",
  ANNIVERSARY_NOT_FOUND: "この記念日は見つかりませんでした。",
  DATE_INVALID: "日付は YYYY-MM-DD 形式で入力してください。",
  MONTH_INVALID: "月は YYYY-MM 形式で指定してください。",
};

function plansErrorMessage(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = PLANS_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function plansErrAction(error: unknown, fallbackRsvp = ""): PlansActionResult {
  if (isBakeError(error)) throw error;
  const reply: ReplyShape =
    error instanceof RpcError && error.tokulyCode && PLANS_ERROR_MESSAGES_JA[error.tokulyCode]
      ? { ok: false, error: PLANS_ERROR_MESSAGES_JA[error.tokulyCode]! }
      : errReply(error);
  return {
    ok: false,
    message: "",
    rsvp: fallbackRsvp,
    routePath: "",
    error: reply.error,
  };
}

function isNotFoundRpc(error: unknown): boolean {
  return (
    error instanceof RpcError &&
    (error.code === "not_found" ||
      error.status === 404 ||
      error.tokulyCode === "PLAN_NOT_FOUND" ||
      error.tokulyCode === "POLL_NOT_FOUND" ||
      error.tokulyCode === "COUNTDOWN_NOT_FOUND" ||
      error.tokulyCode === "ANNIVERSARY_NOT_FOUND")
  );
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

function parseYearMonth(raw: string): { year: number; month: number } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (month < 1 || month > 12) return null;
  return { year, month };
}

function shiftYearMonth(ym: string, delta: number): string {
  const parsed = parseYearMonth(ym);
  if (!parsed) return "";
  const total = parsed.year * 12 + (parsed.month - 1) + delta;
  const year = Math.floor(total / 12);
  const month = (total % 12) + 1;
  if (year < 1900 || year > 2100) return ym;
  return `${year}-${pad2(month)}`;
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
    // Fallback to JST (+09:00) if Intl timeZone is unavailable.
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

function parseCsvList(raw: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const part of raw.split(/[\s,、\n]+/)) {
    const trimmed = part.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

function resolveUserLabel(
  user: UserSummary | undefined,
  fallback = "ともだち",
): {
  userId: string;
  handle: string;
  displayName: string;
} {
  if (!user) return { userId: "", handle: "", displayName: fallback };
  if (user.deleted) return { userId: user.id ?? "", handle: "", displayName: "退会済みユーザー" };
  const handle = user.handle ?? "";
  const displayName = (user.displayName ?? "").trim() || (handle ? `@${handle}` : fallback);
  return {
    userId: user.id ?? "",
    handle,
    displayName,
  };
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

function localizedTextJa(text: LocalizedText | undefined): string {
  if (!text) return "";
  return (text.ja || text.en || "").trim();
}

function planRoleKey(role: PlanRole): string {
  switch (role) {
    case PlanRole.HOST:
      return "host";
    case PlanRole.CO_HOST:
      return "co_host";
    default:
      return "guest";
  }
}

function planRoleLabel(role: PlanRole): string {
  switch (role) {
    case PlanRole.HOST:
      return "主催";
    case PlanRole.CO_HOST:
      return "共同主催";
    case PlanRole.GUEST:
      return "メンバー";
    default:
      return "";
  }
}

function rsvpKey(rsvp: Rsvp): string {
  switch (rsvp) {
    case Rsvp.GOING:
      return "going";
    case Rsvp.MAYBE:
      return "maybe";
    case Rsvp.DECLINED:
      return "declined";
    case Rsvp.WAITLISTED:
      return "waitlisted";
    default:
      return "invited";
  }
}

function rsvpLabel(rsvp: Rsvp): string {
  switch (rsvp) {
    case Rsvp.GOING:
      return "行く！";
    case Rsvp.MAYBE:
      return "たぶん";
    case Rsvp.DECLINED:
      return "行けない";
    case Rsvp.WAITLISTED:
      return "キャンセル待ち";
    case Rsvp.INVITED:
      return "未回答";
    default:
      return "";
  }
}

function parseRsvpInput(raw: string): Rsvp {
  switch (raw.trim().toLowerCase()) {
    case "going":
    case "yes":
      return Rsvp.GOING;
    case "maybe":
      return Rsvp.MAYBE;
    case "declined":
    case "decline":
    case "no":
      return Rsvp.DECLINED;
    default:
      return Rsvp.UNSPECIFIED;
  }
}

function formatPlanTimeLabel(plan: Plan): { timeLabel: string; startDate: string } {
  const t = plan.time;
  const zone = t?.timeZone || DEFAULT_TIME_ZONE;
  if (!t?.start.case) {
    return { timeLabel: "日時未定", startDate: "" };
  }
  if (t.start.case === "startDate") {
    const startDate = t.start.value;
    const endDate = t.end.case === "endDate" ? t.end.value : "";
    const timeLabel = endDate && endDate !== startDate ? `${startDate} 〜 ${endDate}` : startDate;
    return { timeLabel, startDate };
  }
  const startMs = timestampToEpochMs(t.start.value);
  const startDate = formatEpochInZone(startMs, zone).slice(0, 10);
  const startStr = formatEpochInZone(startMs, zone);
  if (t.end.case === "endAt") {
    const endMs = timestampToEpochMs(t.end.value);
    const endStr = formatEpochInZone(endMs, zone);
    const endPart = endStr.slice(0, 10) === startDate ? endStr.slice(11) : endStr;
    return { timeLabel: `${startStr} 〜 ${endPart}`, startDate };
  }
  return { timeLabel: startStr, startDate };
}

function emptyPlanSummary(id = ""): PlanSummaryItem {
  return {
    id,
    title: "",
    emoji: "📅",
    description: "",
    timeLabel: "",
    startDate: "",
    placeName: "",
    placeAddress: "",
    status: "active",
    statusLabel: "",
    over: false,
    myRole: "guest",
    myRsvp: "invited",
    myRsvpLabel: "",
    goingCount: 0,
    maybeCount: 0,
    declinedCount: 0,
    invitedCount: 0,
    waitlistedCount: 0,
    capacity: 0,
    hostUserId: "",
    hostName: "",
    hostHandle: "",
    guestsCanInvite: false,
    remindDayBefore: false,
    remindMinutesBefore: 0,
    checklistCount: 0,
    checklistDoneCount: 0,
    expenseCount: 0,
    commentCount: 0,
    pollId: "",
    cancelReason: "",
  };
}

function mapPlanSummary(plan: Plan): PlanSummaryItem {
  const { timeLabel, startDate } = formatPlanTimeLabel(plan);
  const host = (plan.participants ?? []).find((p) => p.role === PlanRole.HOST);
  const hostInfo = resolveUserLabel(host?.user, "主催者");
  const cancelled = plan.status === PlanStatus.CANCELLED;
  const over = Boolean(plan.over);
  const status = cancelled ? "cancelled" : "active";
  const statusLabel = cancelled ? "中止" : over ? "終了" : "開催予定";

  return {
    id: plan.id ?? "",
    title: plan.title ?? "",
    emoji: plan.emoji || "📅",
    description: plan.description ?? "",
    timeLabel,
    startDate,
    placeName: plan.place?.name ?? "",
    placeAddress: plan.place?.address ?? "",
    status,
    statusLabel,
    over,
    myRole: planRoleKey(plan.myRole),
    myRsvp: rsvpKey(plan.myRsvp),
    myRsvpLabel: rsvpLabel(plan.myRsvp),
    goingCount: safeInt(plan.counts?.going),
    maybeCount: safeInt(plan.counts?.maybe),
    declinedCount: safeInt(plan.counts?.declined),
    invitedCount: safeInt(plan.counts?.invited),
    waitlistedCount: safeInt(plan.counts?.waitlisted),
    capacity: safeInt(plan.capacity),
    hostUserId: plan.hostUserId || hostInfo.userId,
    hostName: hostInfo.displayName,
    hostHandle: hostInfo.handle,
    guestsCanInvite: Boolean(plan.guestsCanInvite),
    remindDayBefore: Boolean(plan.remindDayBefore),
    remindMinutesBefore: safeInt(plan.remindMinutesBefore),
    checklistCount: safeInt(plan.checklistCount),
    checklistDoneCount: safeInt(plan.checklistDoneCount),
    expenseCount: safeInt(plan.expenseCount),
    commentCount: safeInt(plan.commentCount),
    pollId: plan.pollId ?? "",
    cancelReason: plan.cancelReason ?? "",
  };
}

function pollAnswerKey(ans: PollAnswer): string {
  switch (ans) {
    case PollAnswer.YES:
      return "yes";
    case PollAnswer.MAYBE:
      return "maybe";
    case PollAnswer.NO:
      return "no";
    default:
      return "";
  }
}

function pollAnswerLabel(ans: PollAnswer): string {
  switch (ans) {
    case PollAnswer.YES:
      return "○";
    case PollAnswer.MAYBE:
      return "△";
    case PollAnswer.NO:
      return "×";
    default:
      return "未回答";
  }
}

function parsePollAnswerInput(raw: string): PollAnswer {
  switch (raw.trim().toLowerCase()) {
    case "yes":
    case "o":
    case "○":
      return PollAnswer.YES;
    case "maybe":
    case "triangle":
    case "△":
      return PollAnswer.MAYBE;
    case "no":
    case "x":
    case "×":
      return PollAnswer.NO;
    default:
      return PollAnswer.UNSPECIFIED;
  }
}

function formatPollSlotLabel(
  slot: PollSlot,
  timeZone = DEFAULT_TIME_ZONE,
): {
  label: string;
  date: string;
} {
  if (slot.start.case === "date") {
    return { label: slot.start.value, date: slot.start.value };
  }
  if (slot.start.case === "startAt") {
    const startMs = timestampToEpochMs(slot.start.value);
    const startStr = formatEpochInZone(startMs, timeZone);
    const date = startStr.slice(0, 10);
    const endMs = timestampToEpochMs(slot.endAt);
    if (endMs > 0) {
      const endStr = formatEpochInZone(endMs, timeZone);
      return {
        label: `${startStr}〜${endStr.slice(0, 10) === date ? endStr.slice(11) : endStr}`,
        date,
      };
    }
    return { label: startStr, date };
  }
  return { label: "候補", date: "" };
}

function mapPollSlotItem(poll: Poll, slot: PollSlot): PollSlotItem {
  const { label, date } = formatPollSlotLabel(slot, poll.timeZone || DEFAULT_TIME_ZONE);
  return {
    id: slot.id ?? "",
    label,
    date,
    yesCount: safeInt(slot.yesCount),
    maybeCount: safeInt(slot.maybeCount),
    noCount: safeInt(slot.noCount),
    myAnswer: pollAnswerKey(slot.myAnswer),
    myAnswerLabel: pollAnswerLabel(slot.myAnswer),
    isBest: Boolean(poll.bestSlotId) && slot.id === poll.bestSlotId,
    isFinal: Boolean(poll.finalSlotId) && slot.id === poll.finalSlotId,
  };
}

function emptyPollSummary(id = ""): PollSummaryItem {
  return {
    id,
    shortId: "",
    routeId: id ? `poll:${id}` : "",
    title: "",
    description: "",
    status: "open",
    statusLabel: "",
    creatorId: "",
    creatorName: "",
    creatorHandle: "",
    deadlineLabel: "",
    participantCount: 0,
    answeredCount: 0,
    bestSlotId: "",
    finalSlotId: "",
    planId: "",
    mine: false,
    answeredByMe: false,
    openToFriends: true,
    slotCount: 0,
    bestSlotLabel: "",
  };
}

function mapPollSummary(poll: Poll): PollSummaryItem {
  const creator = resolveUserLabel(poll.creator, "作成者");
  const zone = poll.timeZone || DEFAULT_TIME_ZONE;
  const status =
    poll.status === PollStatus.FINALIZED
      ? "finalized"
      : poll.status === PollStatus.CLOSED
        ? "closed"
        : "open";
  const statusLabel =
    status === "finalized" ? "決定済み" : status === "closed" ? "しめきり" : "回答受付中";
  const slots = poll.slots ?? [];
  const bestSlot = slots.find((s) => s.id === poll.bestSlotId) ?? slots[0];
  const bestSlotLabel = bestSlot ? formatPollSlotLabel(bestSlot, zone).label : "";
  const deadlineMs = timestampToEpochMs(poll.deadline);

  return {
    id: poll.id ?? "",
    shortId: poll.shortId ?? "",
    routeId: `poll:${poll.id ?? ""}`,
    title: poll.title ?? "",
    description: poll.description ?? "",
    status,
    statusLabel,
    creatorId: creator.userId,
    creatorName: creator.displayName,
    creatorHandle: creator.handle,
    deadlineLabel: deadlineMs > 0 ? formatEpochInZone(deadlineMs, zone) : "",
    participantCount: safeInt(poll.participantCount),
    answeredCount: safeInt(poll.answeredCount),
    bestSlotId: poll.bestSlotId ?? "",
    finalSlotId: poll.finalSlotId ?? "",
    planId: poll.planId ?? "",
    mine: Boolean(poll.mine),
    answeredByMe: Boolean(poll.answeredByMe),
    openToFriends: Boolean(poll.openToFriends),
    slotCount: slots.length,
    bestSlotLabel,
  };
}

function emptyCountdownItem(id = ""): CountdownItem {
  return {
    id,
    title: "",
    emoji: "⏳",
    date: "",
    nextDate: "",
    daysLeft: 0,
    daysLeftLabel: "",
    repeatsYearly: false,
    sharing: "private",
    sharingLabel: "じぶんだけ",
    ownerId: "",
    ownerName: "",
    ownerHandle: "",
    isMine: false,
  };
}

function mapCountdownItem(c: Countdown, myAccountId: string): CountdownItem {
  const owner = resolveUserLabel(c.owner, "ともだち");
  const daysLeft = safeInt(c.daysLeft);
  const daysLeftLabel =
    daysLeft === 0 ? "今日！" : daysLeft > 0 ? `あと${daysLeft}日` : `${Math.abs(daysLeft)}日前`;
  const sharing =
    c.sharing === CountdownSharing.PROFILE
      ? "profile"
      : c.sharing === CountdownSharing.CHOSEN
        ? "chosen"
        : "private";
  const sharingLabel =
    sharing === "profile"
      ? "プロフィールにピン留め"
      : sharing === "chosen"
        ? "えらんだともだち"
        : "じぶんだけ";
  return {
    id: c.id ?? "",
    title: c.title ?? "",
    emoji: c.emoji || "⏳",
    date: c.date ?? "",
    nextDate: c.nextDate || c.date || "",
    daysLeft,
    daysLeftLabel,
    repeatsYearly: Boolean(c.repeatsYearly),
    sharing,
    sharingLabel,
    ownerId: owner.userId,
    ownerName: owner.displayName,
    ownerHandle: owner.handle,
    isMine: Boolean(myAccountId) && owner.userId === myAccountId,
  };
}

function emptyAnniversaryItem(id = ""): AnniversaryItem {
  return {
    id,
    kind: "friendship",
    kindLabel: "ともだち記念日",
    status: "active",
    statusLabel: "カウント中",
    title: "",
    emoji: "🤝",
    startDate: "",
    countStartDay: false,
    days: 0,
    daysLabel: "",
    partnerId: "",
    partnerName: "",
    partnerHandle: "",
    invitedByMe: false,
    nextMilestoneLabel: "",
    nextMilestoneDaysLeft: 0,
  };
}

function mapAnniversaryItem(a: Anniversary): AnniversaryItem {
  const partner = resolveUserLabel(a.partner, "パートナー");
  const isCouple = a.kind === AnniversaryKind.COUPLE;
  const isPending = a.status === AnniversaryStatus.PENDING;
  const days = safeInt(a.days);
  const nextMilestone = (a.upcoming ?? [])[0];
  const milestoneText = nextMilestone ? localizedTextJa(nextMilestone.label) : "";
  return {
    id: a.id ?? "",
    kind: isCouple ? "couple" : "friendship",
    kindLabel: isCouple ? "カップル記念日" : "ともだち記念日",
    status: isPending ? "pending" : "active",
    statusLabel: isPending ? (a.invitedByMe ? "返事待ち" : "おさそい受信") : "カウント中",
    title: a.title || (isCouple ? "カップル記念日" : "ともだち記念日"),
    emoji: a.emoji || (isCouple ? "💞" : "🤝"),
    startDate: a.startDate ?? "",
    countStartDay: Boolean(a.countStartDay),
    days,
    daysLabel: a.countStartDay ? `${days}日目` : `${days}日`,
    partnerId: partner.userId,
    partnerName: partner.displayName,
    partnerHandle: partner.handle,
    invitedByMe: Boolean(a.invitedByMe),
    nextMilestoneLabel: milestoneText
      ? `${milestoneText}（あと${safeInt(nextMilestone?.daysLeft)}日）`
      : "",
    nextMilestoneDaysLeft: safeInt(nextMilestone?.daysLeft),
  };
}

function mapBirthdayItem(b: Birthday): BirthdayItem {
  const user = resolveUserLabel(b.user, "ともだち");
  const daysLeft = safeInt(b.daysLeft);
  return {
    userId: user.userId,
    handle: user.handle,
    displayName: user.displayName,
    month: safeInt(b.month),
    day: safeInt(b.day),
    nextDate: b.nextDate ?? "",
    daysLeft,
    daysLeftLabel: daysLeft === 0 ? "今日！" : `あと${daysLeft}日`,
  };
}

function calendarKindInfo(kind: CalendarEntryKind): {
  key: string;
  label: string;
  emoji: string;
} {
  switch (kind) {
    case CalendarEntryKind.PLAN:
      return { key: "plan", label: "予定", emoji: "📅" };
    case CalendarEntryKind.POLL_DEADLINE:
      return { key: "poll_deadline", label: "回答しめきり", emoji: "🗳️" };
    case CalendarEntryKind.COUNTDOWN:
      return { key: "countdown", label: "カウントダウン", emoji: "⏳" };
    case CalendarEntryKind.ANNIVERSARY:
      return { key: "anniversary", label: "記念日", emoji: "💞" };
    case CalendarEntryKind.BIRTHDAY:
      return { key: "birthday", label: "誕生日", emoji: "🎂" };
    default:
      return { key: "plan", label: "予定", emoji: "📅" };
  }
}

function mapCalendarEntry(entry: CalendarEntry, idx: number): CalendarEntryItem {
  const info = calendarKindInfo(entry.kind);
  const user = resolveUserLabel(entry.user, "");
  const title = entry.title || localizedTextJa(entry.label) || info.label;
  const startMs = timestampToEpochMs(entry.startAt);
  const timeLabel = startMs > 0 ? formatEpochInZone(startMs).slice(11) : "終日";

  let routePath = "";
  if (entry.kind === CalendarEntryKind.PLAN && entry.refId) {
    routePath = `/plans/${entry.refId}`;
  } else if (entry.kind === CalendarEntryKind.POLL_DEADLINE && entry.refId) {
    routePath = `/plans/poll:${entry.refId}`;
  } else if (entry.kind === CalendarEntryKind.COUNTDOWN && entry.refId) {
    routePath = `/plans/countdown:${entry.refId}`;
  } else if (entry.kind === CalendarEntryKind.ANNIVERSARY && entry.refId) {
    routePath = `/plans/anniv:${entry.refId}`;
  } else if (entry.kind === CalendarEntryKind.BIRTHDAY && user.handle) {
    routePath = `/u/${user.handle}`;
  }

  return {
    key: `${info.key}:${entry.refId || user.userId || idx}:${entry.date}:${idx}`,
    kind: info.key,
    kindLabel: info.label,
    date: entry.date ?? "",
    timeLabel,
    title,
    emoji: entry.emoji || info.emoji,
    refId: entry.refId ?? "",
    routePath,
    rsvpLabel: entry.kind === CalendarEntryKind.PLAN ? rsvpLabel(entry.rsvp) : "",
    userHandle: user.handle,
    userName: user.displayName,
  };
}

function freeWindowKey(w: FreeWindow): string {
  switch (w) {
    case FreeWindow.TODAY:
      return "today";
    case FreeWindow.TONIGHT:
      return "tonight";
    case FreeWindow.WEEKEND:
      return "weekend";
    case FreeWindow.CUSTOM:
      return "custom";
    default:
      return "now";
  }
}

function freeWindowLabel(w: FreeWindow): string {
  switch (w) {
    case FreeWindow.NOW:
      return "今ひま";
    case FreeWindow.TODAY:
      return "今日ずっと";
    case FreeWindow.TONIGHT:
      return "今夜";
    case FreeWindow.WEEKEND:
      return "週末";
    case FreeWindow.CUSTOM:
      return "時間を指定";
    default:
      return "今ひま";
  }
}

function parseFreeWindow(raw: string): FreeWindow {
  switch (raw.trim().toLowerCase()) {
    case "today":
      return FreeWindow.TODAY;
    case "tonight":
      return FreeWindow.TONIGHT;
    case "weekend":
      return FreeWindow.WEEKEND;
    case "custom":
      return FreeWindow.CUSTOM;
    default:
      return FreeWindow.NOW;
  }
}

function freeAudienceKey(a: FreeAudience): string {
  switch (a) {
    case FreeAudience.BEST_FRIENDS:
      return "best_friends";
    case FreeAudience.CHOSEN:
      return "chosen";
    default:
      return "friends";
  }
}

function freeAudienceLabel(a: FreeAudience): string {
  switch (a) {
    case FreeAudience.BEST_FRIENDS:
      return "親友だけ";
    case FreeAudience.CHOSEN:
      return "えらんだともだち";
    default:
      return "ともだち全員";
  }
}

function parseFreeAudience(raw: string): FreeAudience {
  switch (raw.trim().toLowerCase()) {
    case "best_friends":
    case "best":
      return FreeAudience.BEST_FRIENDS;
    case "chosen":
      return FreeAudience.CHOSEN;
    default:
      return FreeAudience.FRIENDS;
  }
}

function emptyFreeStatusItem(): FreeStatusItem {
  return {
    id: "",
    userId: "",
    handle: "",
    displayName: "",
    windowKey: "now",
    windowLabel: "",
    timeRangeLabel: "",
    note: "",
    areaName: "",
    freeNow: false,
    answeredByMe: false,
    audienceKey: "friends",
    audienceLabel: "ともだち全員",
    answerCount: 0,
    endsAtMs: 0,
    endsAtLabel: "",
  };
}

function mapFreeStatusItem(fs: FreeStatus | undefined): FreeStatusItem {
  if (!fs) return emptyFreeStatusItem();
  const user = resolveUserLabel(fs.user, "ともだち");
  const startMs = timestampToEpochMs(fs.startsAt);
  const endsMs = timestampToEpochMs(fs.endsAt);
  const startStr = startMs > 0 ? formatEpochInZone(startMs).slice(11) : "";
  const endStr = endsMs > 0 ? formatEpochInZone(endsMs).slice(11) : "";
  const timeRangeLabel =
    startStr && endStr ? `${startStr}〜${endStr}` : endStr ? `${endStr}まで` : "";
  return {
    id: fs.id ?? "",
    userId: user.userId,
    handle: user.handle,
    displayName: user.displayName,
    windowKey: freeWindowKey(fs.window),
    windowLabel: freeWindowLabel(fs.window),
    timeRangeLabel,
    note: fs.note ?? "",
    areaName: fs.areaName ?? "",
    freeNow: Boolean(fs.freeNow),
    answeredByMe: Boolean(fs.answeredByMe),
    audienceKey: freeAudienceKey(fs.audience),
    audienceLabel: freeAudienceLabel(fs.audience),
    answerCount: safeInt(fs.answerCount),
    endsAtMs: endsMs,
    endsAtLabel: endsMs > 0 ? formatEpochInZone(endsMs) : "",
  };
}

function parsePlanListFilter(raw: string): { key: string; proto: PlanListFilter } {
  switch (raw.trim().toLowerCase()) {
    case "invited":
      return { key: "invited", proto: PlanListFilter.INVITED };
    case "past":
      return { key: "past", proto: PlanListFilter.PAST };
    default:
      return { key: "upcoming", proto: PlanListFilter.UPCOMING };
  }
}

function emptyOverview(planFilter: string, month: string, error = ""): PlansOverviewResult {
  const validMonth = parseYearMonth(month) ? month : "";
  return {
    planFilter,
    plans: [],
    invitedPendingCount: 0,
    polls: [],
    openPollsWaitingCount: 0,
    countdowns: [],
    anniversaries: [],
    birthdays: [],
    shareBirthday: false,
    calendarMonth: validMonth,
    prevCalendarMonth: validMonth ? shiftYearMonth(validMonth, -1) : "",
    nextCalendarMonth: validMonth ? shiftYearMonth(validMonth, 1) : "",
    calendarEntries: [],
    calendarSummary: "",
    freeFriendsCount: 0,
    myFreeActive: false,
    myFreeSummary: "",
    error,
  };
}

function emptyDetail(resolvedId = "", error = ""): PlanDetailResult {
  return {
    found: false,
    itemType: "",
    resolvedId,
    plan: emptyPlanSummary(resolvedId),
    participants: [],
    checklist: [],
    poll: emptyPollSummary(resolvedId),
    pollSlots: [],
    pollParticipants: [],
    countdown: emptyCountdownItem(resolvedId),
    anniversary: emptyAnniversaryItem(resolvedId),
    friends: [],
    canEdit: false,
    canCancelOrDelete: false,
    canLeave: false,
    canRsvp: false,
    error,
  };
}

function buildPlanDetailResult(
  plan: Plan,
  friends: PlansFriendOption[],
  isMinor: boolean,
  myAccountId: string,
): PlanDetailResult {
  const mappedPlan = mapPlanSummary(plan);
  const participants: PlanParticipantItem[] = (plan.participants ?? [])
    .filter((p) => isUserAllowed(p.user, myAccountId, isMinor))
    .map((p: PlanParticipant) => {
      const u = resolveUserLabel(p.user, "メンバー");
      return {
        userId: u.userId,
        handle: u.handle,
        displayName: u.displayName,
        role: planRoleKey(p.role),
        roleLabel: planRoleLabel(p.role),
        rsvp: rsvpKey(p.rsvp),
        rsvpLabel: rsvpLabel(p.rsvp),
        comment: p.comment ?? "",
        waitlistPosition: safeInt(p.waitlistPosition),
      };
    });
  const checklist: PlanChecklistItem[] = (plan.checklist ?? []).map((it) => ({
    id: it.id ?? "",
    kind: it.kind === ChecklistKind.TODO ? "todo" : "bring",
    kindLabel: it.kind === ChecklistKind.TODO ? "やること" : "持ち物",
    text: it.text ?? "",
    done: Boolean(it.done),
    claimedByMe: Boolean(myAccountId) && it.claimedByUserId === myAccountId,
  }));

  const isHost = plan.myRole === PlanRole.HOST;
  const isCoHost = plan.myRole === PlanRole.CO_HOST;
  const cancelled = plan.status === PlanStatus.CANCELLED;
  const over = Boolean(plan.over);

  return {
    found: true,
    itemType: "plan",
    resolvedId: plan.id,
    plan: mappedPlan,
    participants,
    checklist,
    poll: emptyPollSummary(),
    pollSlots: [],
    pollParticipants: [],
    countdown: emptyCountdownItem(),
    anniversary: emptyAnniversaryItem(),
    friends,
    canEdit: (isHost || isCoHost) && !cancelled,
    canCancelOrDelete: isHost && !cancelled,
    canLeave: !isHost,
    canRsvp: !cancelled && !over,
    error: "",
  };
}

function buildPollDetailResult(
  poll: Poll,
  friends: PlansFriendOption[],
  isMinor: boolean,
  myAccountId: string,
): PlanDetailResult {
  const mappedPoll = mapPollSummary(poll);
  const pollSlots = (poll.slots ?? []).map((slot) => mapPollSlotItem(poll, slot));
  const pollParticipants: PollParticipantItem[] = (poll.participants ?? [])
    .filter((p) => isUserAllowed(p.user, myAccountId, isMinor))
    .map((p: PollParticipant) => {
      const u = resolveUserLabel(p.user, "メンバー");
      const answered = (p.answers ?? []).length > 0;
      const summary = (p.answers ?? [])
        .map((a) => pollAnswerLabel(a.answer))
        .filter((x) => x !== "未回答")
        .join(" ");
      return {
        userId: u.userId,
        handle: u.handle,
        displayName: u.displayName,
        invited: Boolean(p.invited),
        answered,
        comment: p.comment ?? "",
        answersSummary: summary,
      };
    });

  return {
    found: true,
    itemType: "poll",
    resolvedId: poll.id,
    plan: emptyPlanSummary(),
    participants: [],
    checklist: [],
    poll: mappedPoll,
    pollSlots,
    pollParticipants,
    countdown: emptyCountdownItem(),
    anniversary: emptyAnniversaryItem(),
    friends,
    canEdit: Boolean(poll.mine) && poll.status !== PollStatus.FINALIZED,
    canCancelOrDelete: Boolean(poll.mine),
    canLeave: !poll.mine,
    canRsvp: false,
    error: "",
  };
}

async function fetchFriendOptions(
  store: Store,
  myAccountId: string,
  isMinor: boolean,
): Promise<{ friends: PlansFriendOption[]; error: string }> {
  try {
    const res = await callAuthedUnary(store, FriendService.method.listFriends, {
      userId: "",
      query: "",
      page: { limit: 50, cursor: "" },
    });
    const friends: PlansFriendOption[] = [];
    for (const f of res.friends ?? []) {
      if (!isUserAllowed(f.user, myAccountId, isMinor)) continue;
      const u = resolveUserLabel(f.user, "");
      if (!u.userId) continue;
      friends.push({
        userId: u.userId,
        handle: u.handle,
        displayName: f.nickname?.trim() || u.displayName,
      });
    }
    return { friends, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { friends: [], error: plansErrorMessage(error) };
  }
}

/** Loads the plans overview across plans, polls, countdowns/anniversaries, birthdays, free board, and calendar. */
export async function plansLoadOverview(
  args:
    | [number, string, string, boolean?]
    | [number, string, string]
    | [number, string]
    | [number]
    | [],
  store: Store,
): Promise<PlansOverviewResult> {
  const authGen = typeof args[0] === "number" ? args[0] : 1;
  const { key: filterKey, proto: filterProto } = parsePlanListFilter(
    typeof args[1] === "string" ? args[1] : "upcoming",
  );
  const requestedMonth = typeof args[2] === "string" ? args[2].trim() : "";
  const isMinor = args[3] === true;

  if (authGen <= 0) return emptyOverview(filterKey, requestedMonth);

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyOverview(filterKey, requestedMonth, "ログインが必要です。");
  syncRuntimeAccount(store);

  const [
    plansRes,
    invitedRes,
    pollsRes,
    countdownsRes,
    annivRes,
    birthdaysRes,
    settingsRes,
    freeRes,
  ] = await Promise.allSettled([
    callAuthedUnary(store, PlanService.method.listPlans, {
      filter: filterProto,
      includeDeclined: filterKey === "past",
      page: { limit: 50, cursor: "" },
    }),
    filterProto === PlanListFilter.INVITED
      ? Promise.resolve(null)
      : callAuthedUnary(store, PlanService.method.listPlans, {
          filter: PlanListFilter.INVITED,
          includeDeclined: false,
          page: { limit: 50, cursor: "" },
        }),
    callAuthedUnary(store, PollService.method.listPolls, {
      page: { limit: 50, cursor: "" },
    }),
    callAuthedUnary(store, AnniversaryService.method.listCountdowns, {
      page: { limit: 50, cursor: "" },
    }),
    callAuthedUnary(store, AnniversaryService.method.listAnniversaries, {}),
    callAuthedUnary(store, AnniversaryService.method.listBirthdays, {}),
    callAuthedUnary(store, AnniversaryService.method.getPlansSettings, {}),
    callAuthedUnary(store, FreeService.method.listFreeFriends, {
      page: { limit: 50, cursor: "" },
    }),
  ]);

  const settled = [
    plansRes,
    invitedRes,
    pollsRes,
    countdownsRes,
    annivRes,
    birthdaysRes,
    settingsRes,
    freeRes,
  ];
  for (const s of settled) {
    if (s.status === "rejected" && isBakeError(s.reason)) {
      throw s.reason;
    }
  }

  let firstError = "";
  const recordErr = (res: PromiseSettledResult<unknown>) => {
    if (res.status === "rejected" && !firstError) {
      firstError = plansErrorMessage(res.reason);
    }
  };
  recordErr(plansRes);
  recordErr(pollsRes);

  const plansList: PlanSummaryItem[] = [];
  if (plansRes.status === "fulfilled" && plansRes.value) {
    for (const p of plansRes.value.plans ?? []) {
      if (!p.id || runtimeState.deletedPlanIds.has(p.id)) continue;
      runtimeState.planCache.set(p.id, p);
      plansList.push(mapPlanSummary(p));
    }
  }

  let invitedPendingCount = 0;
  if (filterProto === PlanListFilter.INVITED) {
    invitedPendingCount = plansList.length;
  } else if (invitedRes.status === "fulfilled" && invitedRes.value) {
    invitedPendingCount = (invitedRes.value.plans ?? []).filter(
      (p) => p.id && !runtimeState.deletedPlanIds.has(p.id),
    ).length;
  }

  const pollsList: PollSummaryItem[] = [];
  let openPollsWaitingCount = 0;
  if (pollsRes.status === "fulfilled" && pollsRes.value) {
    for (const q of pollsRes.value.polls ?? []) {
      if (!q.id || runtimeState.deletedPollIds.has(q.id)) continue;
      runtimeState.pollCache.set(q.id, q);
      if (q.shortId) runtimeState.pollCache.set(q.shortId, q);
      const mapped = mapPollSummary(q);
      pollsList.push(mapped);
      if (q.status === PollStatus.OPEN && !q.answeredByMe) {
        openPollsWaitingCount += 1;
      }
    }
  }

  const countdowns: CountdownItem[] = [];
  if (countdownsRes.status === "fulfilled" && countdownsRes.value) {
    for (const c of countdownsRes.value.countdowns ?? []) {
      if (!c.id || runtimeState.deletedCountdownIds.has(c.id)) continue;
      if (!isUserAllowed(c.owner, ctx.accountId, isMinor)) continue;
      countdowns.push(mapCountdownItem(c, ctx.accountId));
    }
  }

  const anniversaries: AnniversaryItem[] = [];
  if (annivRes.status === "fulfilled" && annivRes.value) {
    for (const a of annivRes.value.anniversaries ?? []) {
      if (!a.id || runtimeState.endedAnniversaryIds.has(a.id)) continue;
      if (!isUserAllowed(a.partner, ctx.accountId, isMinor)) continue;
      anniversaries.push(mapAnniversaryItem(a));
    }
  }

  const birthdays: BirthdayItem[] = [];
  if (birthdaysRes.status === "fulfilled" && birthdaysRes.value) {
    for (const b of birthdaysRes.value.birthdays ?? []) {
      if (!isUserAllowed(b.user, ctx.accountId, isMinor)) continue;
      birthdays.push(mapBirthdayItem(b));
    }
  }

  const shareBirthday =
    settingsRes.status === "fulfilled" && settingsRes.value
      ? Boolean(settingsRes.value.settings?.shareBirthday)
      : false;

  let freeFriendsCount = 0;
  let myFreeActive = false;
  let myFreeSummary = "";
  if (freeRes.status === "fulfilled" && freeRes.value) {
    freeFriendsCount = (freeRes.value.statuses ?? []).filter((s) =>
      isUserAllowed(s.user, ctx.accountId, isMinor),
    ).length;
    if (freeRes.value.mine) {
      myFreeActive = true;
      const mineItem = mapFreeStatusItem(freeRes.value.mine);
      myFreeSummary = mineItem.note
        ? `${mineItem.windowLabel}・${mineItem.note}`
        : mineItem.windowLabel;
    }
  }

  // Determine valid YYYY-MM for CalendarService.getCalendar: use explicit month or infer from loaded items.
  let effectiveMonth = parseYearMonth(requestedMonth) ? requestedMonth : "";
  if (!effectiveMonth) {
    const candidateDates = [
      plansList.find((p) => parseYmdParts(p.startDate))?.startDate ?? "",
      countdowns.find((c) => parseYmdParts(c.nextDate))?.nextDate ?? "",
      birthdays.find((b) => parseYmdParts(b.nextDate))?.nextDate ?? "",
      pollsList
        .find((q) => parseYmdParts(q.bestSlotLabel.slice(0, 10)))
        ?.bestSlotLabel.slice(0, 10) ?? "",
    ];
    const firstValid = candidateDates.find((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
    if (firstValid) {
      effectiveMonth = firstValid.slice(0, 7);
    }
  }

  let calendarEntries: CalendarEntryItem[] = [];
  if (effectiveMonth) {
    try {
      const calRes = await callAuthedUnary(store, CalendarService.method.getCalendar, {
        month: effectiveMonth,
        timeZone: DEFAULT_TIME_ZONE,
      });
      calendarEntries = (calRes.entries ?? [])
        .filter((e) => isUserAllowed(e.user, ctx.accountId, isMinor))
        .map((e, idx) => mapCalendarEntry(e, idx));
    } catch (error) {
      if (isBakeError(error)) throw error;
      if (!firstError) firstError = plansErrorMessage(error);
    }
  }

  const calendarSummary = effectiveMonth
    ? calendarEntries.length > 0
      ? `${effectiveMonth} の予定・イベント ${calendarEntries.length}件`
      : `${effectiveMonth} の登録予定はありません`
    : "カレンダータブで月別の予定を確認できます";

  return {
    planFilter: filterKey,
    plans: plansList,
    invitedPendingCount,
    polls: pollsList,
    openPollsWaitingCount,
    countdowns,
    anniversaries,
    birthdays,
    shareBirthday,
    calendarMonth: effectiveMonth,
    prevCalendarMonth: effectiveMonth ? shiftYearMonth(effectiveMonth, -1) : "",
    nextCalendarMonth: effectiveMonth ? shiftYearMonth(effectiveMonth, 1) : "",
    calendarEntries,
    calendarSummary,
    freeFriendsCount,
    myFreeActive,
    myFreeSummary,
    error: firstError,
  };
}

/** Loads friend options for plan/poll/free/anniversary invitations. */
export async function plansLoadFriends(
  args: [number, boolean?] | [number] | [],
  store: Store,
): Promise<PlansFriendsResult> {
  const authGen = typeof args[0] === "number" ? args[0] : 1;
  const isMinor = args[1] === true;
  if (authGen <= 0) return { friends: [], error: "" };

  const ctx = activeAuthContext(store);
  if (!ctx) return { friends: [], error: "ログインが必要です。" };
  syncRuntimeAccount(store);

  return fetchFriendOptions(store, ctx.accountId, isMinor);
}

/** Loads own "ひま" broadcast status, incoming "あそぼ！" answers, and free friends. */
export async function plansLoadFreeBoard(
  args: [number, boolean?] | [number] | [],
  store: Store,
): Promise<PlansFreeBoardResult> {
  const authGen = typeof args[0] === "number" ? args[0] : 1;
  const isMinor = args[1] === true;
  if (authGen <= 0) {
    return {
      hasMine: false,
      mine: emptyFreeStatusItem(),
      statuses: [],
      answers: [],
      friends: [],
      error: "",
    };
  }

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      hasMine: false,
      mine: emptyFreeStatusItem(),
      statuses: [],
      answers: [],
      friends: [],
      error: "ログインが必要です。",
    };
  }
  syncRuntimeAccount(store);

  const [boardRes, answersRes, friendsRes] = await Promise.allSettled([
    callAuthedUnary(store, FreeService.method.listFreeFriends, {
      page: { limit: 50, cursor: "" },
    }),
    callAuthedUnary(store, FreeService.method.listFreeAnswers, {
      page: { limit: 30, cursor: "" },
    }),
    fetchFriendOptions(store, ctx.accountId, isMinor),
  ]);

  if (boardRes.status === "rejected" && isBakeError(boardRes.reason)) throw boardRes.reason;
  if (answersRes.status === "rejected" && isBakeError(answersRes.reason)) throw answersRes.reason;
  if (friendsRes.status === "rejected" && isBakeError(friendsRes.reason)) throw friendsRes.reason;

  if (boardRes.status === "rejected") {
    return {
      hasMine: false,
      mine: emptyFreeStatusItem(),
      statuses: [],
      answers: [],
      friends: friendsRes.status === "fulfilled" ? friendsRes.value.friends : [],
      error: plansErrorMessage(boardRes.reason),
    };
  }

  const mineRaw = boardRes.value.mine;
  const hasMine = Boolean(mineRaw && (mineRaw.id || mineRaw.window !== FreeWindow.UNSPECIFIED));
  const statuses = (boardRes.value.statuses ?? [])
    .filter((s) => isUserAllowed(s.user, ctx.accountId, isMinor))
    .map(mapFreeStatusItem);

  const answers: FreeAnswerItem[] =
    answersRes.status === "fulfilled"
      ? (answersRes.value.answers ?? [])
          .filter((a) => isUserAllowed(a.user, ctx.accountId, isMinor))
          .map((a) => {
            const u = resolveUserLabel(a.user, "ともだち");
            const ms = timestampToEpochMs(a.createdAt);
            return {
              userId: u.userId,
              handle: u.handle,
              displayName: u.displayName,
              message: a.message ?? "",
              createdAtLabel: ms > 0 ? formatEpochInZone(ms) : "",
            };
          })
      : [];

  return {
    hasMine,
    mine: mapFreeStatusItem(mineRaw),
    statuses,
    answers,
    friends: friendsRes.status === "fulfilled" ? friendsRes.value.friends : [],
    error: "",
  };
}

/** Publishes or updates the caller's "ひま" broadcast status. */
export async function plansSetFreeStatus(
  args: [string, string, string, string, string, number],
  store: Store,
): Promise<PlansActionResult> {
  const windowKey = (args[0] ?? "now").trim();
  const note = (args[1] ?? "").trim();
  const areaName = (args[2] ?? "").trim();
  const audienceKey = (args[3] ?? "friends").trim();
  const chosenIds = parseCsvList(args[4] ?? "");
  const nowMs = typeof args[5] === "number" && Number.isFinite(args[5]) ? args[5] : 0;

  if (note.length > MAX_FREE_NOTE) {
    return {
      ok: false,
      message: "",
      rsvp: "",
      routePath: "",
      error: `ひとことは${MAX_FREE_NOTE}文字以内で入力してください。`,
    };
  }
  if (areaName.length > MAX_FREE_AREA) {
    return {
      ok: false,
      message: "",
      rsvp: "",
      routePath: "",
      error: `エリア名は${MAX_FREE_AREA}文字以内で入力してください。`,
    };
  }

  const audience = parseFreeAudience(audienceKey);
  if (audience === FreeAudience.CHOSEN && chosenIds.length === 0) {
    return {
      ok: false,
      message: "",
      rsvp: "",
      routePath: "",
      error: "見せるともだちを1人以上選んでください。",
    };
  }
  if (chosenIds.length > MAX_CHOSEN_FREE) {
    return {
      ok: false,
      message: "",
      rsvp: "",
      routePath: "",
      error: `えらべるともだちは${MAX_CHOSEN_FREE}人までです。`,
    };
  }

  const freeWindow = parseFreeWindow(windowKey);
  let startsAt: { seconds: bigint; nanos: number } | undefined;
  let endsAt: { seconds: bigint; nanos: number } | undefined;
  if (freeWindow === FreeWindow.CUSTOM) {
    if (nowMs <= 0) {
      return {
        ok: false,
        message: "",
        rsvp: "",
        routePath: "",
        error: "現在時刻の取得に失敗しました。",
      };
    }
    startsAt = epochMsToTimestamp(nowMs);
    endsAt = epochMsToTimestamp(nowMs + 3 * 3600 * 1000);
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, FreeService.method.setFreeStatus, {
      window: freeWindow,
      startsAt,
      endsAt,
      note,
      areaName,
      audience,
      chosenUserIds: audience === FreeAudience.CHOSEN ? chosenIds : [],
    });
    const label = res.status ? freeWindowLabel(res.status.window) : freeWindowLabel(freeWindow);
    return {
      ok: true,
      message: `「${label}」でひまを公開しました！`,
      rsvp: "",
      routePath: "",
      error: "",
    };
  } catch (error) {
    return plansErrAction(error);
  }
}

/** Clears the caller's active "ひま" status early. */
export async function plansClearFreeStatus(
  _args: [] | [number],
  store: Store,
): Promise<PlansActionResult> {
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, FreeService.method.clearFreeStatus, {});
    return {
      ok: true,
      message: "ひまを終了しました。",
      rsvp: "",
      routePath: "",
      error: "",
    };
  } catch (error) {
    return plansErrAction(error);
  }
}

/** Sends "あそぼ！" to a friend's free status and optionally opens a direct chat. */
export async function plansAnswerFreeStatus(
  args: [string, string, boolean] | [string, string] | [string],
  store: Store,
): Promise<PlansFreeAnswerResult> {
  const userId = (args[0] ?? "").trim();
  const message = (args[1] ?? "").trim();
  const alsoOpenChat = Boolean(args[2]);

  if (!userId) {
    return {
      ok: false,
      userId: "",
      handle: "",
      displayName: "",
      conversationId: "",
      suggestedPlace: "",
      message: "",
      error: "対象のともだちが指定されていません。",
    };
  }
  if (message.length > 100) {
    return {
      ok: false,
      userId,
      handle: "",
      displayName: "",
      conversationId: "",
      suggestedPlace: "",
      message: "",
      error: "ひとことは100文字以内で入力してください。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const ansRes = await callAuthedUnary(store, FreeService.method.answerFreeStatus, {
      userId,
      message,
    });
    const peer = resolveUserLabel(ansRes.status?.user ?? ansRes.answer?.user, "ともだち");
    let conversationId = "";
    if (alsoOpenChat) {
      const convRes = await callAuthedUnary(store, ConversationService.method.openDirect, {
        userId,
      });
      conversationId = convRes.conversation?.id ?? "";
    }
    return {
      ok: true,
      userId,
      handle: peer.handle,
      displayName: peer.displayName,
      conversationId,
      suggestedPlace: ansRes.planDraft?.place?.name ?? ansRes.status?.areaName ?? "",
      message: `${peer.displayName} に「あそぼ！」を送りました！`,
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      userId,
      handle: "",
      displayName: "",
      conversationId: "",
      suggestedPlace: "",
      message: "",
      error: plansErrorMessage(error),
    };
  }
}

/** Opens a direct chat conversation with a friend from Plans / Free. */
export async function plansOpenFriendChat(
  args: [string],
  store: Store,
): Promise<PlansOpenChatResult> {
  const userId = (args[0] ?? "").trim();
  if (!userId) {
    return {
      ok: false,
      conversationId: "",
      routePath: "",
      error: "チャット相手のユーザーIDが指定されていません。",
    };
  }
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, ConversationService.method.openDirect, { userId });
    const convId = res.conversation?.id ?? "";
    if (!convId) {
      return {
        ok: false,
        conversationId: "",
        routePath: "",
        error: "チャットルームを開けませんでした。",
      };
    }
    return {
      ok: true,
      conversationId: convId,
      routePath: `/chat/${convId}`,
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      conversationId: "",
      routePath: "",
      error: plansErrorMessage(error),
    };
  }
}

/** Creates a new plan via PlanService.createPlan. */
export async function plansCreatePlan(
  args: [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    boolean,
    number,
  ],
  store: Store,
): Promise<PlansCreateResult> {
  const title = (args[0] ?? "").trim();
  const emoji = (args[1] ?? "").trim() || "📅";
  const description = (args[2] ?? "").trim();
  const whenKind = (args[3] ?? "tbd").trim();
  const startDate = (args[4] ?? "").trim();
  const startTime = (args[5] ?? "").trim();
  const placeName = (args[6] ?? "").trim();
  const placeAddress = (args[7] ?? "").trim();
  const inviteeIds = parseCsvList(args[8] ?? "");
  const capacityRaw = (args[9] ?? "").trim();
  const guestsCanInvite = Boolean(args[10]);
  const nowMs = typeof args[11] === "number" && Number.isFinite(args[11]) ? args[11] : 0;

  if (!title) {
    return {
      ok: false,
      itemType: "plan",
      itemId: "",
      routePath: "",
      message: "",
      error: "予定のタイトルを入力してください。",
    };
  }
  if (title.length > MAX_PLAN_TITLE) {
    return {
      ok: false,
      itemType: "plan",
      itemId: "",
      routePath: "",
      message: "",
      error: `タイトルは${MAX_PLAN_TITLE}文字以内で入力してください。`,
    };
  }
  if (description.length > MAX_PLAN_DESC) {
    return {
      ok: false,
      itemType: "plan",
      itemId: "",
      routePath: "",
      message: "",
      error: `メモは${MAX_PLAN_DESC}文字以内で入力してください。`,
    };
  }

  let capacity = 0;
  if (capacityRaw) {
    if (!/^\d+$/.test(capacityRaw)) {
      return {
        ok: false,
        itemType: "plan",
        itemId: "",
        routePath: "",
        message: "",
        error: "定員は1〜10,000の整数で入力してください。",
      };
    }
    capacity = Number(capacityRaw);
    if (capacity < 1 || capacity > 10000) {
      return {
        ok: false,
        itemType: "plan",
        itemId: "",
        routePath: "",
        message: "",
        error: "定員は1〜10,000人で入力してください。",
      };
    }
  }

  let timeInput:
    | {
        start:
          | { case: "startDate"; value: string }
          | { case: "startAt"; value: { seconds: bigint; nanos: number } };
        timeZone: string;
      }
    | undefined;

  if (whenKind === "date") {
    if (!parseYmdParts(startDate)) {
      return {
        ok: false,
        itemType: "plan",
        itemId: "",
        routePath: "",
        message: "",
        error: "開催日を YYYY-MM-DD 形式で入力してください。",
      };
    }
    timeInput = {
      start: { case: "startDate", value: startDate },
      timeZone: DEFAULT_TIME_ZONE,
    };
  } else if (whenKind === "time") {
    const startMs = localDateTimeToEpochMs(startDate, startTime, DEFAULT_TIME_ZONE);
    if (startMs === null) {
      return {
        ok: false,
        itemType: "plan",
        itemId: "",
        routePath: "",
        message: "",
        error: "開催日(YYYY-MM-DD)と開始時刻(HH:MM)を正しく入力してください。",
      };
    }
    if (nowMs > 0 && startMs < nowMs - 31 * 86_400_000) {
      return {
        ok: false,
        itemType: "plan",
        itemId: "",
        routePath: "",
        message: "",
        error: "日時は過去31日以内で指定してください。",
      };
    }
    const ts = epochMsToTimestamp(startMs);
    if (!ts) {
      return {
        ok: false,
        itemType: "plan",
        itemId: "",
        routePath: "",
        message: "",
        error: "日時の変換に失敗しました。",
      };
    }
    timeInput = {
      start: { case: "startAt", value: ts },
      timeZone: DEFAULT_TIME_ZONE,
    };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, PlanService.method.createPlan, {
      title,
      emoji,
      description,
      time: timeInput,
      place:
        placeName || placeAddress
          ? { name: placeName || placeAddress, placeId: "", address: placeAddress }
          : undefined,
      inviteeIds,
      guestsCanInvite,
      capacity,
      remindDayBefore: true,
      remindMinutesBefore: 60,
      currency: "JPY",
    });
    const plan = res.plan;
    const planId = plan?.id ?? "";
    if (plan && planId) {
      runtimeState.planCache.set(planId, plan);
    }
    return {
      ok: true,
      itemType: "plan",
      itemId: planId,
      routePath: planId ? `/plans/${planId}` : "/plans",
      message: "予定を作成しました！",
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      itemType: "plan",
      itemId: "",
      routePath: "",
      message: "",
      error: plansErrorMessage(error),
    };
  }
}

/** Creates a date poll via PollService.createPoll. */
export async function plansCreatePoll(
  args: [string, string, string, string, boolean, string, string, number],
  store: Store,
): Promise<PlansCreateResult> {
  const title = (args[0] ?? "").trim();
  const description = (args[1] ?? "").trim();
  const candidateDatesCsv = args[2] ?? "";
  const candidateTime = (args[3] ?? "").trim();
  const openToFriends = Boolean(args[4]);
  const deadlineDate = (args[5] ?? "").trim();
  const inviteeIds = parseCsvList(args[6] ?? "");
  const nowMs = typeof args[7] === "number" && Number.isFinite(args[7]) ? args[7] : 0;

  if (!title) {
    return {
      ok: false,
      itemType: "poll",
      itemId: "",
      routePath: "",
      message: "",
      error: "日程調整のタイトルを入力してください。",
    };
  }
  if (title.length > MAX_POLL_TITLE) {
    return {
      ok: false,
      itemType: "poll",
      itemId: "",
      routePath: "",
      message: "",
      error: `タイトルは${MAX_POLL_TITLE}文字以内で入力してください。`,
    };
  }
  if (description.length > MAX_POLL_DESC) {
    return {
      ok: false,
      itemType: "poll",
      itemId: "",
      routePath: "",
      message: "",
      error: `メモは${MAX_POLL_DESC}文字以内で入力してください。`,
    };
  }

  const days = parseCsvList(candidateDatesCsv);
  if (days.length === 0) {
    return {
      ok: false,
      itemType: "poll",
      itemId: "",
      routePath: "",
      message: "",
      error: "候補日を1つ以上（YYYY-MM-DD）入力してください。",
    };
  }
  if (days.length > MAX_POLL_SLOTS) {
    return {
      ok: false,
      itemType: "poll",
      itemId: "",
      routePath: "",
      message: "",
      error: `候補日は${MAX_POLL_SLOTS}件まで指定できます。`,
    };
  }

  const slots: Array<{
    start:
      | { case: "date"; value: string }
      | { case: "startAt"; value: { seconds: bigint; nanos: number } };
  }> = [];

  for (const d of days) {
    if (!parseYmdParts(d)) {
      return {
        ok: false,
        itemType: "poll",
        itemId: "",
        routePath: "",
        message: "",
        error: `候補日「${d}」は YYYY-MM-DD 形式で入力してください。`,
      };
    }
    if (candidateTime) {
      const ms = localDateTimeToEpochMs(d, candidateTime, DEFAULT_TIME_ZONE);
      const ts = ms !== null ? epochMsToTimestamp(ms) : undefined;
      if (!ts) {
        return {
          ok: false,
          itemType: "poll",
          itemId: "",
          routePath: "",
          message: "",
          error: "候補時刻は HH:MM 形式で入力してください。",
        };
      }
      slots.push({ start: { case: "startAt", value: ts } });
    } else {
      slots.push({ start: { case: "date", value: d } });
    }
  }

  let deadlineTs: { seconds: bigint; nanos: number } | undefined;
  if (deadlineDate) {
    const dlMs = localDateTimeToEpochMs(deadlineDate, "23:59", DEFAULT_TIME_ZONE);
    if (dlMs === null) {
      return {
        ok: false,
        itemType: "poll",
        itemId: "",
        routePath: "",
        message: "",
        error: "回答しめきり日は YYYY-MM-DD 形式で入力してください。",
      };
    }
    if (nowMs > 0 && dlMs <= nowMs) {
      return {
        ok: false,
        itemType: "poll",
        itemId: "",
        routePath: "",
        message: "",
        error: "回答しめきり日は未来の日付を指定してください。",
      };
    }
    deadlineTs = epochMsToTimestamp(dlMs);
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, PollService.method.createPoll, {
      title,
      description,
      slots: slots as PollSlotInput[],
      inviteeIds,
      openToFriends,
      deadline: deadlineTs,
      timeZone: DEFAULT_TIME_ZONE,
    });
    const poll = res.poll;
    const pollId = poll?.id ?? "";
    if (poll && pollId) {
      runtimeState.pollCache.set(pollId, poll);
      if (poll.shortId) runtimeState.pollCache.set(poll.shortId, poll);
    }
    return {
      ok: true,
      itemType: "poll",
      itemId: pollId,
      routePath: pollId ? `/plans/poll:${pollId}` : "/plans",
      message: "日程調整を作成しました！",
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      itemType: "poll",
      itemId: "",
      routePath: "",
      message: "",
      error: plansErrorMessage(error),
    };
  }
}

/** Creates a countdown via AnniversaryService.createCountdown. */
export async function plansCreateCountdown(
  args: [string, string, string, boolean, string, string],
  store: Store,
): Promise<PlansCreateResult> {
  const title = (args[0] ?? "").trim();
  const emoji = (args[1] ?? "").trim() || "⏳";
  const date = (args[2] ?? "").trim();
  const repeatsYearly = Boolean(args[3]);
  const sharingKey = (args[4] ?? "private").trim().toLowerCase();
  const sharedWithIds = parseCsvList(args[5] ?? "");

  if (!title) {
    return {
      ok: false,
      itemType: "countdown",
      itemId: "",
      routePath: "",
      message: "",
      error: "カウントダウンのタイトルを入力してください。",
    };
  }
  if (title.length > MAX_COUNTDOWN_TITLE) {
    return {
      ok: false,
      itemType: "countdown",
      itemId: "",
      routePath: "",
      message: "",
      error: `タイトルは${MAX_COUNTDOWN_TITLE}文字以内で入力してください。`,
    };
  }
  if (!parseYmdParts(date)) {
    return {
      ok: false,
      itemType: "countdown",
      itemId: "",
      routePath: "",
      message: "",
      error: "日付は YYYY-MM-DD 形式で入力してください。",
    };
  }

  const sharing =
    sharingKey === "profile"
      ? CountdownSharing.PROFILE
      : sharingKey === "chosen"
        ? CountdownSharing.CHOSEN
        : CountdownSharing.PRIVATE;

  if (sharing === CountdownSharing.CHOSEN && sharedWithIds.length === 0) {
    return {
      ok: false,
      itemType: "countdown",
      itemId: "",
      routePath: "",
      message: "",
      error: "共有するともだちを1人以上選んでください。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, AnniversaryService.method.createCountdown, {
      title,
      emoji,
      date,
      repeatsYearly,
      sharing,
      sharedWithIds: sharing === CountdownSharing.CHOSEN ? sharedWithIds : [],
    });
    const cdId = res.countdown?.id ?? "";
    return {
      ok: true,
      itemType: "countdown",
      itemId: cdId,
      routePath: cdId ? `/plans/countdown:${cdId}` : "/plans",
      message: "カウントダウンを作成しました！",
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      itemType: "countdown",
      itemId: "",
      routePath: "",
      message: "",
      error: plansErrorMessage(error),
    };
  }
}

/** Starts a friendship counter or sends a couple anniversary invite. */
export async function plansStartAnniversary(
  args: [string, string, string],
  store: Store,
): Promise<PlansCreateResult> {
  const kindKey = (args[0] ?? "friendship").trim().toLowerCase();
  const userId = (args[1] ?? "").trim();
  const startDate = (args[2] ?? "").trim();

  if (!userId) {
    return {
      ok: false,
      itemType: "anniversary",
      itemId: "",
      routePath: "",
      message: "",
      error: "相手のともだちを選んでください。",
    };
  }
  if (startDate && !parseYmdParts(startDate)) {
    return {
      ok: false,
      itemType: "anniversary",
      itemId: "",
      routePath: "",
      message: "",
      error: "はじまりの日は YYYY-MM-DD 形式で入力してください。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const isCouple = kindKey === "couple";
    const res = isCouple
      ? await callAuthedUnary(store, AnniversaryService.method.inviteCouple, {
          userId,
          startDate,
        })
      : await callAuthedUnary(store, AnniversaryService.method.startFriendshipCounter, {
          userId,
          startDate,
        });
    const annivId = res.anniversary?.id ?? "";
    return {
      ok: true,
      itemType: "anniversary",
      itemId: annivId,
      routePath: annivId ? `/plans/anniv:${annivId}` : "/plans",
      message: isCouple
        ? "カップル記念日のおさそいを送りました！"
        : "ともだち記念日カウンターをはじめました！",
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      itemType: "anniversary",
      itemId: "",
      routePath: "",
      message: "",
      error: plansErrorMessage(error),
    };
  }
}

/** Accepts or declines a couple anniversary invitation. */
export async function plansRespondCoupleInvite(
  args: [string, boolean],
  store: Store,
): Promise<PlansActionResult> {
  const anniversaryId = (args[0] ?? "").trim();
  const accept = Boolean(args[1]);
  if (!anniversaryId) {
    return plansErrAction(new Error("記念日IDが指定されていません。"));
  }
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, AnniversaryService.method.respondCoupleInvite, {
      anniversaryId,
      accept,
    });
    if (!accept) {
      runtimeState.endedAnniversaryIds.add(anniversaryId);
    }
    return {
      ok: true,
      message: accept ? "カップル記念日をはじめました！" : "おさそいを辞退しました。",
      rsvp: "",
      routePath: "",
      error: "",
    };
  } catch (error) {
    return plansErrAction(error);
  }
}

/** Deletes a countdown by ID. */
export async function plansDeleteCountdown(
  args: [string],
  store: Store,
): Promise<PlansActionResult> {
  const countdownId = (args[0] ?? "").trim();
  if (!countdownId) return plansErrAction(new Error("カウントダウンIDが指定されていません。"));
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, AnniversaryService.method.deleteCountdown, { countdownId });
    runtimeState.deletedCountdownIds.add(countdownId);
    return {
      ok: true,
      message: "カウントダウンを削除しました。",
      rsvp: "",
      routePath: "",
      error: "",
    };
  } catch (error) {
    return plansErrAction(error);
  }
}

/** Ends an anniversary counter or withdraws a couple invite. */
export async function plansEndAnniversary(
  args: [string],
  store: Store,
): Promise<PlansActionResult> {
  const anniversaryId = (args[0] ?? "").trim();
  if (!anniversaryId) return plansErrAction(new Error("記念日IDが指定されていません。"));
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, AnniversaryService.method.endAnniversary, { anniversaryId });
    runtimeState.endedAnniversaryIds.add(anniversaryId);
    return {
      ok: true,
      message: "記念日カウンターを終了しました。",
      rsvp: "",
      routePath: "",
      error: "",
    };
  } catch (error) {
    return plansErrAction(error);
  }
}

/** Toggles whether friends can see the caller's birthday in Plans. */
export async function plansToggleShareBirthday(
  args: [boolean],
  store: Store,
): Promise<PlansActionResult> {
  const shareBirthday = Boolean(args[0]);
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, AnniversaryService.method.updatePlansSettings, {
      shareBirthday,
    });
    return {
      ok: true,
      message: shareBirthday
        ? "誕生日をともだちに共有する設定にしました。"
        : "誕生日の共有をオフにしました。",
      rsvp: "",
      routePath: "",
      error: "",
    };
  } catch (error) {
    return plansErrAction(error);
  }
}

/** Loads plan, poll, countdown, or anniversary detail cleanly (supporting `poll:` prefix or fallback). */
export async function plansLoadDetail(
  args: [number, string, boolean?] | [number, string],
  store: Store,
): Promise<PlanDetailResult> {
  const authGen = typeof args[0] === "number" ? args[0] : 1;
  const rawId = (args[1] ?? "").trim();
  const isMinor = args[2] === true;

  if (authGen <= 0 || !rawId) return emptyDetail(rawId);

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyDetail(rawId, "ログインが必要です。");
  syncRuntimeAccount(store);

  const friendsFuture = fetchFriendOptions(store, ctx.accountId, isMinor);

  // Prefix `countdown:`
  if (rawId.startsWith("countdown:")) {
    const cdId = rawId.slice("countdown:".length).trim();
    if (!cdId || runtimeState.deletedCountdownIds.has(cdId)) {
      return emptyDetail(cdId);
    }
    try {
      const [cdRes, frRes] = await Promise.all([
        callAuthedUnary(store, AnniversaryService.method.getCountdown, { countdownId: cdId }),
        friendsFuture,
      ]);
      if (!cdRes.countdown) return emptyDetail(cdId);
      const item = mapCountdownItem(cdRes.countdown, ctx.accountId);
      return {
        ...emptyDetail(cdId),
        found: true,
        itemType: "countdown",
        resolvedId: cdId,
        countdown: item,
        friends: frRes.friends,
        canCancelOrDelete: item.isMine,
      };
    } catch (error) {
      if (isBakeError(error)) throw error;
      if (isNotFoundRpc(error)) return emptyDetail(cdId);
      return emptyDetail(cdId, plansErrorMessage(error));
    }
  }

  // Prefix `anniv:`
  if (rawId.startsWith("anniv:")) {
    const annivId = rawId.slice("anniv:".length).trim();
    if (!annivId || runtimeState.endedAnniversaryIds.has(annivId)) {
      return emptyDetail(annivId);
    }
    try {
      const [annivRes, frRes] = await Promise.all([
        callAuthedUnary(store, AnniversaryService.method.listAnniversaries, {}),
        friendsFuture,
      ]);
      const found = (annivRes.anniversaries ?? []).find((a) => a.id === annivId);
      if (!found) return emptyDetail(annivId);
      const item = mapAnniversaryItem(found);
      return {
        ...emptyDetail(annivId),
        found: true,
        itemType: "anniversary",
        resolvedId: annivId,
        anniversary: item,
        friends: frRes.friends,
        canCancelOrDelete: true,
      };
    } catch (error) {
      if (isBakeError(error)) throw error;
      if (isNotFoundRpc(error)) return emptyDetail(annivId);
      return emptyDetail(annivId, plansErrorMessage(error));
    }
  }

  // Prefix `poll:`
  if (rawId.startsWith("poll:")) {
    const pollId = rawId.slice("poll:".length).trim();
    if (!pollId || runtimeState.deletedPollIds.has(pollId)) {
      return emptyDetail(pollId);
    }
    try {
      const [pollRes, frRes] = await Promise.all([
        callAuthedUnary(store, PollService.method.getPoll, { pollId }),
        friendsFuture,
      ]);
      if (!pollRes.poll) return emptyDetail(pollId);
      runtimeState.pollCache.set(pollRes.poll.id, pollRes.poll);
      if (pollRes.poll.shortId) runtimeState.pollCache.set(pollRes.poll.shortId, pollRes.poll);
      return buildPollDetailResult(pollRes.poll, frRes.friends, isMinor, ctx.accountId);
    } catch (error) {
      if (isBakeError(error)) throw error;
      if (isNotFoundRpc(error)) return emptyDetail(pollId);
      return emptyDetail(pollId, plansErrorMessage(error));
    }
  }

  // Unprefixed: if cached as a poll (and not a plan), try PollService first; otherwise try PlanService then fallback to PollService.
  const cachedAsPoll = runtimeState.pollCache.has(rawId) && !runtimeState.planCache.has(rawId);
  if (cachedAsPoll) {
    if (runtimeState.deletedPollIds.has(rawId)) return emptyDetail(rawId);
    try {
      const [pollRes, frRes] = await Promise.all([
        callAuthedUnary(store, PollService.method.getPoll, { pollId: rawId }),
        friendsFuture,
      ]);
      if (pollRes.poll) {
        runtimeState.pollCache.set(pollRes.poll.id, pollRes.poll);
        return buildPollDetailResult(pollRes.poll, frRes.friends, isMinor, ctx.accountId);
      }
    } catch (error) {
      if (isBakeError(error)) throw error;
      if (!isNotFoundRpc(error)) return emptyDetail(rawId, plansErrorMessage(error));
    }
  }

  if (!runtimeState.deletedPlanIds.has(rawId)) {
    try {
      const [planRes, frRes] = await Promise.all([
        callAuthedUnary(store, PlanService.method.getPlan, { planId: rawId }),
        friendsFuture,
      ]);
      if (planRes.plan?.id) {
        runtimeState.planCache.set(planRes.plan.id, planRes.plan);
        return buildPlanDetailResult(planRes.plan, frRes.friends, isMinor, ctx.accountId);
      }
    } catch (error) {
      if (isBakeError(error)) throw error;
      if (!isNotFoundRpc(error)) {
        return emptyDetail(rawId, plansErrorMessage(error));
      }
    }
  }

  // Fallback to PollService.getPoll
  if (!runtimeState.deletedPollIds.has(rawId)) {
    try {
      const [pollRes, frRes] = await Promise.all([
        callAuthedUnary(store, PollService.method.getPoll, { pollId: rawId }),
        friendsFuture,
      ]);
      if (pollRes.poll?.id) {
        runtimeState.pollCache.set(pollRes.poll.id, pollRes.poll);
        if (pollRes.poll.shortId) runtimeState.pollCache.set(pollRes.poll.shortId, pollRes.poll);
        return buildPollDetailResult(pollRes.poll, frRes.friends, isMinor, ctx.accountId);
      }
    } catch (error) {
      if (isBakeError(error)) throw error;
      if (isNotFoundRpc(error)) return emptyDetail(rawId);
      return emptyDetail(rawId, plansErrorMessage(error));
    }
  }

  return emptyDetail(rawId);
}

/** Sends an RSVP response (`going` | `maybe` | `declined`) with optional comment to PlanService.respondToPlan. */
export async function plansRespondRsvp(
  args: [string, string, string] | [string, string],
  store: Store,
): Promise<PlansActionResult> {
  const planId = (args[0] ?? "").trim();
  const rsvpRaw = (args[1] ?? "").trim();
  const comment = (args[2] ?? "").trim();

  if (!planId) return plansErrAction(new Error("予定IDが指定されていません。"));
  const rsvp = parseRsvpInput(rsvpRaw);
  if (rsvp === Rsvp.UNSPECIFIED) {
    return {
      ok: false,
      message: "",
      rsvp: "",
      routePath: "",
      error: "出欠の選択が正しくありません。",
    };
  }
  if (comment.length > 140) {
    return {
      ok: false,
      message: "",
      rsvp: "",
      routePath: "",
      error: "ひとことは140文字以内で入力してください。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, PlanService.method.respondToPlan, {
      planId,
      rsvp,
      comment,
    });
    if (res.plan?.id) {
      runtimeState.planCache.set(res.plan.id, res.plan);
    }
    const resultingRsvp = res.rsvp !== Rsvp.UNSPECIFIED ? res.rsvp : rsvp;
    const key = rsvpKey(resultingRsvp);
    const msg =
      resultingRsvp === Rsvp.WAITLISTED
        ? "定員がいっぱいのためキャンセル待ちに入りました。"
        : `「${rsvpLabel(resultingRsvp)}」で返事しました！`;
    return {
      ok: true,
      message: msg,
      rsvp: key,
      routePath: "",
      error: "",
    };
  } catch (error) {
    return plansErrAction(error);
  }
}

/** Votes on a poll slot (`yes` | `maybe` | `no`) while preserving existing answers on other slots. */
export async function plansVotePoll(
  args: [string, string, string, string] | [string, string, string],
  store: Store,
): Promise<PlansActionResult> {
  const pollId = (args[0] ?? "").trim();
  const slotId = (args[1] ?? "").trim();
  const answerRaw = (args[2] ?? "").trim();
  const comment = (args[3] ?? "").trim();

  if (!pollId || !slotId) {
    return plansErrAction(new Error("日程調整または候補日が指定されていません。"));
  }
  const nextAnswer = parsePollAnswerInput(answerRaw);
  if (nextAnswer === PollAnswer.UNSPECIFIED) {
    return {
      ok: false,
      message: "",
      rsvp: "",
      routePath: "",
      error: "○・△・×から選んでください。",
    };
  }
  if (comment.length > 140) {
    return {
      ok: false,
      message: "",
      rsvp: "",
      routePath: "",
      error: "ひとことは140文字以内で入力してください。",
    };
  }

  try {
    syncRuntimeAccount(store);
    let poll = runtimeState.pollCache.get(pollId);
    if (!poll) {
      const got = await callAuthedUnary(store, PollService.method.getPoll, { pollId });
      poll = got.poll;
    }

    const answerMap = new Map<string, PollAnswer>();
    for (const slot of poll?.slots ?? []) {
      if (slot.id && slot.myAnswer !== PollAnswer.UNSPECIFIED) {
        answerMap.set(slot.id, slot.myAnswer);
      }
    }
    answerMap.set(slotId, nextAnswer);

    const answers: Array<{ slotId: string; answer: PollAnswer }> = [];
    for (const [sid, ans] of answerMap.entries()) {
      answers.push({ slotId: sid, answer: ans });
    }

    const res = await callAuthedUnary(store, PollService.method.answerPoll, {
      pollId,
      answers: answers as SlotAnswer[],
      comment,
    });
    if (res.poll?.id) {
      runtimeState.pollCache.set(res.poll.id, res.poll);
      if (res.poll.shortId) runtimeState.pollCache.set(res.poll.shortId, res.poll);
    }

    return {
      ok: true,
      message: `回答を「${pollAnswerLabel(nextAnswer)}」で保存しました！`,
      rsvp: "",
      routePath: "",
      error: "",
    };
  } catch (error) {
    return plansErrAction(error);
  }
}

/** Finalizes a poll into a Plan via PollService.finalizePoll. */
export async function plansFinalizePoll(
  args: [string, string, string, string] | [string, string],
  store: Store,
): Promise<PlansActionResult> {
  const pollId = (args[0] ?? "").trim();
  const slotId = (args[1] ?? "").trim();
  const placeName = (args[2] ?? "").trim();
  const description = (args[3] ?? "").trim();

  if (!pollId) return plansErrAction(new Error("日程調整IDが指定されていません。"));
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, PollService.method.finalizePoll, {
      pollId,
      slotId,
      emoji: "🎉",
      place: placeName ? { name: placeName, placeId: "", address: "" } : undefined,
      description,
    });
    if (res.poll?.id) {
      runtimeState.pollCache.set(res.poll.id, res.poll);
    }
    if (res.plan?.id) {
      runtimeState.planCache.set(res.plan.id, res.plan);
    }
    const planId = res.plan?.id ?? res.poll?.planId ?? "";
    return {
      ok: true,
      message: "日程を決定して予定を作成しました！",
      rsvp: "",
      routePath: planId ? `/plans/${planId}` : "",
      error: "",
    };
  } catch (error) {
    return plansErrAction(error);
  }
}

/** Closes or reopens a poll via PollService.closePoll / PollService.reopenPoll. */
export async function plansTogglePollClosed(
  args: [string, boolean],
  store: Store,
): Promise<PlansActionResult> {
  const pollId = (args[0] ?? "").trim();
  const close = Boolean(args[1]);
  if (!pollId) return plansErrAction(new Error("日程調整IDが指定されていません。"));
  try {
    syncRuntimeAccount(store);
    const res = close
      ? await callAuthedUnary(store, PollService.method.closePoll, { pollId })
      : await callAuthedUnary(store, PollService.method.reopenPoll, { pollId });
    if (res.poll?.id) {
      runtimeState.pollCache.set(res.poll.id, res.poll);
    }
    return {
      ok: true,
      message: close ? "日程調整をしめきりました。" : "日程調整の受付を再開しました。",
      rsvp: "",
      routePath: "",
      error: "",
    };
  } catch (error) {
    return plansErrAction(error);
  }
}

/** Invites additional friends to an existing plan or poll. */
export async function plansInviteParticipants(
  args: [string, string, string],
  store: Store,
): Promise<PlansActionResult> {
  const itemType = (args[0] ?? "plan").trim().toLowerCase();
  const targetId = (args[1] ?? "").trim();
  const userIds = parseCsvList(args[2] ?? "");

  if (!targetId) return plansErrAction(new Error("招待先のIDが指定されていません。"));
  if (userIds.length === 0) {
    return {
      ok: false,
      message: "",
      rsvp: "",
      routePath: "",
      error: "招待するともだちを1人以上選んでください。",
    };
  }

  try {
    syncRuntimeAccount(store);
    if (itemType === "poll") {
      const res = await callAuthedUnary(store, PollService.method.inviteToPoll, {
        pollId: targetId,
        userIds,
      });
      if (res.poll?.id) runtimeState.pollCache.set(res.poll.id, res.poll);
      return {
        ok: true,
        message: `${safeInt(res.invitedCount)}人を日程調整に招待しました！`,
        rsvp: "",
        routePath: "",
        error: "",
      };
    }
    const res = await callAuthedUnary(store, PlanService.method.inviteToPlan, {
      planId: targetId,
      userIds,
    });
    if (res.plan?.id) runtimeState.planCache.set(res.plan.id, res.plan);
    return {
      ok: true,
      message: `${safeInt(res.invitedCount)}人を予定に招待しました！`,
      rsvp: "",
      routePath: "",
      error: "",
    };
  } catch (error) {
    return plansErrAction(error);
  }
}

/** Toggles completion of a plan checklist item. */
export async function plansToggleChecklistItem(
  args: [string, boolean],
  store: Store,
): Promise<PlansActionResult> {
  const itemId = (args[0] ?? "").trim();
  const done = Boolean(args[1]);
  if (!itemId) return plansErrAction(new Error("アイテムIDが指定されていません。"));
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, PlanService.method.updateChecklistItem, {
      itemId,
      done,
    });
    return {
      ok: true,
      message: done ? "チェックリストを完了にしました。" : "未完了に戻しました。",
      rsvp: "",
      routePath: "",
      error: "",
    };
  } catch (error) {
    return plansErrAction(error);
  }
}

/** Adds a checklist item (bring / todo) to a plan. */
export async function plansAddChecklistItem(
  args: [string, string, string],
  store: Store,
): Promise<PlansActionResult> {
  const planId = (args[0] ?? "").trim();
  const kindKey = (args[1] ?? "bring").trim().toLowerCase();
  const text = (args[2] ?? "").trim();

  if (!planId) return plansErrAction(new Error("予定IDが指定されていません。"));
  if (!text) {
    return {
      ok: false,
      message: "",
      rsvp: "",
      routePath: "",
      error: "持ち物・やることを入力してください。",
    };
  }
  if (text.length > MAX_CHECKLIST_TEXT) {
    return {
      ok: false,
      message: "",
      rsvp: "",
      routePath: "",
      error: `${MAX_CHECKLIST_TEXT}文字以内で入力してください。`,
    };
  }
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, PlanService.method.addChecklistItem, {
      planId,
      kind: kindKey === "todo" ? ChecklistKind.TODO : ChecklistKind.BRING,
      text,
    });
    return {
      ok: true,
      message: "リストに追加しました！",
      rsvp: "",
      routePath: "",
      error: "",
    };
  } catch (error) {
    return plansErrAction(error);
  }
}

/** Cancels/leaves a plan, deletes/leaves a poll, or deletes a countdown/anniversary. */
export async function plansCancelOrDeleteItem(
  args: [string, string, string, string] | [string, string, string],
  store: Store,
): Promise<PlansActionResult> {
  const itemType = (args[0] ?? "plan").trim().toLowerCase();
  const targetId = (args[1] ?? "").trim();
  const mode = (args[2] ?? "delete").trim().toLowerCase();
  const reason = (args[3] ?? "").trim();

  if (!targetId) return plansErrAction(new Error("対象IDが指定されていません。"));
  try {
    syncRuntimeAccount(store);
    if (itemType === "poll") {
      if (mode === "leave") {
        await callAuthedUnary(store, PollService.method.leavePoll, { pollId: targetId });
        runtimeState.deletedPollIds.add(targetId);
        return {
          ok: true,
          message: "日程調整から抜けました。",
          rsvp: "",
          routePath: "/plans",
          error: "",
        };
      }
      await callAuthedUnary(store, PollService.method.deletePoll, { pollId: targetId });
      runtimeState.deletedPollIds.add(targetId);
      return {
        ok: true,
        message: "日程調整を削除しました。",
        rsvp: "",
        routePath: "/plans",
        error: "",
      };
    }

    if (itemType === "countdown") {
      await callAuthedUnary(store, AnniversaryService.method.deleteCountdown, {
        countdownId: targetId,
      });
      runtimeState.deletedCountdownIds.add(targetId);
      return {
        ok: true,
        message: "カウントダウンを削除しました。",
        rsvp: "",
        routePath: "/plans",
        error: "",
      };
    }

    if (itemType === "anniversary") {
      await callAuthedUnary(store, AnniversaryService.method.endAnniversary, {
        anniversaryId: targetId,
      });
      runtimeState.endedAnniversaryIds.add(anniversaryIdOrTarget(targetId));
      return {
        ok: true,
        message: "記念日カウンターを終了しました。",
        rsvp: "",
        routePath: "/plans",
        error: "",
      };
    }

    if (mode === "leave") {
      await callAuthedUnary(store, PlanService.method.leavePlan, { planId: targetId });
      runtimeState.deletedPlanIds.add(targetId);
      return {
        ok: true,
        message: "予定から抜けました。",
        rsvp: "",
        routePath: "/plans",
        error: "",
      };
    }

    const res = await callAuthedUnary(store, PlanService.method.cancelPlan, {
      planId: targetId,
      reason,
    });
    if (res.plan?.id) {
      runtimeState.planCache.set(res.plan.id, res.plan);
    }
    return {
      ok: true,
      message: "予定を中止しました。",
      rsvp: "",
      routePath: "",
      error: "",
    };
  } catch (error) {
    return plansErrAction(error);
  }
}

function anniversaryIdOrTarget(id: string): string {
  return id;
}

export const plansHandlers = {
  plansLoadOverview,
  plansLoadFriends,
  plansLoadFreeBoard,
  plansSetFreeStatus,
  plansClearFreeStatus,
  plansAnswerFreeStatus,
  plansOpenFriendChat,
  plansCreatePlan,
  plansCreatePoll,
  plansCreateCountdown,
  plansStartAnniversary,
  plansRespondCoupleInvite,
  plansDeleteCountdown,
  plansEndAnniversary,
  plansToggleShareBirthday,
  plansLoadDetail,
  plansRespondRsvp,
  plansVotePoll,
  plansFinalizePoll,
  plansTogglePollClosed,
  plansInviteParticipants,
  plansToggleChecklistItem,
  plansAddChecklistItem,
  plansCancelOrDeleteItem,
} as const;
