import type { Store } from "../../../app.contract.d.ts";
import type { LocalizedText, UserSummary } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  type Badge,
  BadgeRarity,
  BadgeService,
  BadgeTier,
  type LeaderboardEntry,
  LeaderboardPeriod,
  LeaderboardService,
  type Mission,
  MissionDifficulty,
  MissionPeriod,
  MissionService,
  MissionState,
  QuestService,
  type Season,
  type Streak,
  StreakService,
  StreakState,
  StreakTurn,
} from "../../../gen/tokuly/quest/v1/quest_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

export interface QuestXpSourceItem {
  key: string;
  name: string;
  emoji: string;
  xpToday: number;
  dailyCap: number;
  capped: boolean;
  progressPercent: number;
  progressFraction: number;
}

export interface QuestStreakItem {
  friendUserId: string;
  friendHandle: string;
  friendDisplayName: string;
  friendAvatarUrl: string;
  days: number;
  bestDays: number;
  state: string;
  stateLabel: string;
  waitingOn: string;
  turnLabel: string;
  nextMilestone: number;
  milestoneLeft: number;
  milestonePercent: number;
  milestoneFraction: number;
  startedOn: string;
  lostDays: number;
  expiresAtLabel: string;
  restorableUntilMs: number;
  restorableUntilLabel: string;
}

export interface QuestMissionItem {
  id: string;
  key: string;
  period: string;
  periodLabel: string;
  difficulty: string;
  difficultyLabel: string;
  title: string;
  description: string;
  emoji: string;
  progress: number;
  target: number;
  progressPercent: number;
  progressFraction: number;
  state: string;
  stateLabel: string;
  rewardCoins: number;
  rewardXp: number;
  rewardBadgeKey: string;
  rewardBadgeEmoji: string;
  periodStart: string;
  endsAtLabel: string;
  rerolled: boolean;
  path: string;
  canClaim: boolean;
  canReroll: boolean;
}

export interface QuestBadgeItem {
  id: string;
  key: string;
  familyKey: string;
  familyName: string;
  familyEmoji: string;
  line: string;
  tier: number;
  tierLabel: string;
  name: string;
  description: string;
  emoji: string;
  secret: boolean;
  hiddenSecret: boolean;
  titleText: string;
  rarity: number;
  rarityLabel: string;
  ownerShareLabel: string;
  owned: boolean;
  earnedAtLabel: string;
  progress: number;
  target: number;
  progressPercent: number;
  progressFraction: number;
  times: number;
  equipped: boolean;
  wearingTitle: boolean;
}

export interface QuestDashboardResult {
  level: number;
  totalXp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  xpToNextLevel: number;
  levelProgressPercent: number;
  levelFraction: number;
  xpToday: number;
  activeDays: number;
  badgeCount: number;
  titleKey: string;
  titleText: string;
  todayLabel: string;
  dayResetsAtLabel: string;
  sources: QuestXpSourceItem[];
  currentStreakDays: number;
  bestStreakDays: number;
  activeStreakCount: number;
  expiringStreakCount: number;
  lostStreakCount: number;
  restoreCostCoins: number;
  restoreAvailable: boolean;
  restoreAvailableAgainOn: string;
  streaks: QuestStreakItem[];
  dailyClaimedCount: number;
  dailyRequiredCount: number;
  dailyBonusCoins: number;
  dailyBonusXp: number;
  dailyBonusGranted: boolean;
  rerollsLeft: number;
  unclaimedCount: number;
  claimableCount: number;
  activeMissions: QuestMissionItem[];
  featuredBadges: QuestBadgeItem[];
  error: string;
}

export interface QuestMissionsResult {
  category: string;
  missions: QuestMissionItem[];
  dailyCount: number;
  weeklyCount: number;
  eventCount: number;
  claimableCount: number;
  dailyClaimedCount: number;
  dailyRequiredCount: number;
  dailyBonusCoins: number;
  dailyBonusXp: number;
  dailyBonusGranted: boolean;
  rerollsLeft: number;
  dailyResetsAtLabel: string;
  weeklyResetsAtLabel: string;
  seasonName: string;
  seasonXp: number;
  seasonRank: number;
  seasonEndsOn: string;
  error: string;
}

export interface QuestClaimResult {
  ok: boolean;
  missionId: string;
  granted: boolean;
  rewardCoins: number;
  rewardXp: number;
  bonusCoins: number;
  bonusXp: number;
  unlockedBadgeKey: string;
  unlockedBadgeName: string;
  newLevel: number;
  newTotalXp: number;
  dailyClaimed: number;
  dailyRequired: number;
  dailyBonusGranted: boolean;
  message: string;
  error: string;
}

export interface QuestRerollResult {
  ok: boolean;
  missionId: string;
  newTitle: string;
  rerollsLeft: number;
  message: string;
  error: string;
}

export interface QuestBadgesResult {
  filter: string;
  ownedCount: number;
  totalCount: number;
  showcaseCount: number;
  maxShowcase: number;
  activeTitleKey: string;
  activeTitleText: string;
  showcase: QuestBadgeItem[];
  badges: QuestBadgeItem[];
  error: string;
}

export interface QuestBadgeEquipResult {
  ok: boolean;
  badgeKey: string;
  equipped: boolean;
  showcaseCount: number;
  message: string;
  error: string;
}

export interface QuestBadgeTitleResult {
  ok: boolean;
  badgeKey: string;
  titleText: string;
  wearing: boolean;
  message: string;
  error: string;
}

export interface QuestLeaderboardEntryItem {
  rank: number;
  rankMark: string;
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  value: number;
  me: boolean;
  level: number;
  titleText: string;
  unitLabel: string;
}

export interface QuestLeaderboardResult {
  scope: string;
  effectiveScope: string;
  period: string;
  minorRestricted: boolean;
  boardKey: string;
  boardName: string;
  boardEmoji: string;
  unitLabel: string;
  periodStart: string;
  periodEnd: string;
  rankedCount: number;
  meRank: number;
  meValue: number;
  meDisplayName: string;
  seasonName: string;
  seasonStartsOn: string;
  seasonEndsOn: string;
  seasonXp: number;
  seasonRank: number;
  seasonGroupSize: number;
  seasonBadgeRank: number;
  seasonBadgeKey: string;
  seasonBadgeName: string;
  seasonStanding: string;
  entries: QuestLeaderboardEntryItem[];
  error: string;
}

export interface QuestFriendOwnerItem {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
}

export interface QuestDetailResult {
  found: boolean;
  itemKind: string;
  id: string;
  key: string;
  title: string;
  subtitle: string;
  description: string;
  emoji: string;
  categoryLabel: string;
  badgeTierLabel: string;
  badgeRarityLabel: string;
  ownerShareLabel: string;
  unlockTitleText: string;
  owned: boolean;
  equipped: boolean;
  wearingTitle: boolean;
  showcaseCount: number;
  maxShowcase: number;
  secret: boolean;
  hiddenSecret: boolean;
  earnedAtLabel: string;
  timesEarned: number;
  missionPeriod: string;
  missionDifficultyLabel: string;
  missionState: string;
  missionStateLabel: string;
  missionPath: string;
  endsAtLabel: string;
  rerolled: boolean;
  rewardCoins: number;
  rewardXp: number;
  rewardBadgeKey: string;
  progress: number;
  target: number;
  progressPercent: number;
  progressFraction: number;
  canClaim: boolean;
  canReroll: boolean;
  canEquip: boolean;
  canWearTitle: boolean;
  friendOwnerCount: number;
  friendOwners: QuestFriendOwnerItem[];
  error: string;
}

export interface QuestRestoreStreakResult {
  ok: boolean;
  userId: string;
  days: number;
  coinsSpent: number;
  message: string;
  error: string;
}

export interface QuestRuntimeSnapshot {
  accountId: string;
  level: number;
  xpToday: number;
  showcaseKeys: string[];
  activeTitleBadgeKey: string;
  cachedMissionIds: string[];
  lastLeaderboardScope: string;
}

const MAX_SHOWCASE_SIZE = 5;
const STREAK_MILESTONES = [3, 7, 30, 100, 365, 500, 1000] as const;

const PATH_ALIASES: Record<string, string> = {
  "/study": "/school/study",
  "/wallet": "/me/wallet",
  "/settings": "/me/settings",
  "/quest/ranking": "/quest/leaderboard",
};

const runtimeState: QuestRuntimeSnapshot & { missionsById: Map<string, Mission> } = {
  accountId: "",
  level: 0,
  xpToday: 0,
  showcaseKeys: [],
  activeTitleBadgeKey: "",
  cachedMissionIds: [],
  lastLeaderboardScope: "",
  missionsById: new Map(),
};

function resetQuestRuntimeState(): void {
  runtimeState.accountId = "";
  runtimeState.level = 0;
  runtimeState.xpToday = 0;
  runtimeState.showcaseKeys = [];
  runtimeState.activeTitleBadgeKey = "";
  runtimeState.cachedMissionIds = [];
  runtimeState.lastLeaderboardScope = "";
  runtimeState.missionsById.clear();
}

function syncRuntimeAccount(store: Store): void {
  const ctx = activeAuthContext(store);
  const nextAccountId = ctx?.accountId ?? "";
  if (runtimeState.accountId !== nextAccountId) {
    resetQuestRuntimeState();
    runtimeState.accountId = nextAccountId;
  }
}

registerForget("quest", () => {
  resetQuestRuntimeState();
});

export function getQuestRuntimeSnapshotForTests(): QuestRuntimeSnapshot {
  return {
    accountId: runtimeState.accountId,
    level: runtimeState.level,
    xpToday: runtimeState.xpToday,
    showcaseKeys: [...runtimeState.showcaseKeys],
    activeTitleBadgeKey: runtimeState.activeTitleBadgeKey,
    cachedMissionIds: [...runtimeState.cachedMissionIds],
    lastLeaderboardScope: runtimeState.lastLeaderboardScope,
  };
}

const QUEST_ERROR_MESSAGES_JA: Record<string, string> = {
  MISSION_NOT_FOUND: "対象のミッションが見つかりませんでした。",
  MISSION_NOT_COMPLETED: "ミッションの達成条件をまだ満たしていません。",
  MISSION_NOT_ACTIVE: "このミッションは入れ替えできません。",
  NO_REROLL_LEFT: "本日の入れ替え回数はすでに使い切っています。",
  NO_OTHER_MISSION: "入れ替え候補のミッションが見つかりませんでした。",
  BADGE_NOT_FOUND: "バッジが見つかりませんでした。",
  TOO_MANY_BADGES: "ショーケースに飾れるバッジは最大5個までです。",
  DUPLICATE_BADGE: "同じバッジは重複して設定できません。",
  BADGE_NOT_OWNED: "まだ獲得していないバッジは設定できません。",
  BADGE_HAS_NO_TITLE: "このバッジには設定できる称号がありません。",
  NOT_FRIENDS: "ともだちではないため操作できません。",
  STREAK_NOT_LOST: "このストリークは途切れていません。",
  RESTORE_WINDOW_OVER: "ストリークを復活できる24時間の期限を過ぎています。",
  RESTORE_ALREADY_USED: "今月のストリーク復活はすでに使用済みです。",
  INSUFFICIENT_COINS: "コインが足りません。",
  BOARD_NOT_FOUND: "ランキングボードが見つかりませんでした。",
  PERIOD_NOT_SUPPORTED: "選択した期間は現在サポートされていません。",
};

function questReadError(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = QUEST_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function questActionError(error: unknown): string {
  return questReadError(error);
}

function isNotFoundRpc(error: unknown): boolean {
  if (isBakeError(error)) throw error;
  if (!(error instanceof RpcError)) return false;
  return (
    error.code === "not_found" ||
    error.tokulyCode === "BADGE_NOT_FOUND" ||
    error.tokulyCode === "BOARD_NOT_FOUND" ||
    error.tokulyCode === "MISSION_NOT_FOUND"
  );
}

function pickText(text?: LocalizedText | null): string {
  if (!text) return "";
  return (text.ja || text.en || "").trim();
}

function clampFraction(done: number, total: number): number {
  if (!Number.isFinite(done) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.min(1, Math.max(0, done / total));
}

function toPercent(fraction: number): number {
  return Math.round(Math.min(1, Math.max(0, fraction)) * 100);
}

function normalizeMissionPath(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (!trimmed) return "";
  const aliased = PATH_ALIASES[trimmed] ?? trimmed;
  return aliased.startsWith("/") ? aliased : "";
}

function missionPeriodKey(period: MissionPeriod): string {
  switch (period) {
    case MissionPeriod.DAILY:
      return "daily";
    case MissionPeriod.WEEKLY:
      return "weekly";
    default:
      return "event";
  }
}

function missionPeriodLabel(period: MissionPeriod): string {
  switch (period) {
    case MissionPeriod.DAILY:
      return "デイリー";
    case MissionPeriod.WEEKLY:
      return "ウィークリー";
    default:
      return "イベント";
  }
}

function missionDifficultyKey(diff: MissionDifficulty): string {
  switch (diff) {
    case MissionDifficulty.EASY:
      return "easy";
    case MissionDifficulty.NORMAL:
      return "normal";
    case MissionDifficulty.HARD:
      return "hard";
    default:
      return "";
  }
}

function missionDifficultyLabel(diff: MissionDifficulty): string {
  switch (diff) {
    case MissionDifficulty.EASY:
      return "かんたん";
    case MissionDifficulty.NORMAL:
      return "ふつう";
    case MissionDifficulty.HARD:
      return "むずかしい";
    default:
      return "";
  }
}

function missionStateKey(state: MissionState): string {
  switch (state) {
    case MissionState.ACTIVE:
      return "active";
    case MissionState.COMPLETED:
      return "completed";
    case MissionState.CLAIMED:
      return "claimed";
    case MissionState.EXPIRED:
      return "expired";
    default:
      return "active";
  }
}

function missionStateLabel(state: MissionState): string {
  switch (state) {
    case MissionState.ACTIVE:
      return "進行中";
    case MissionState.COMPLETED:
      return "達成・受取待ち";
    case MissionState.CLAIMED:
      return "受取済み";
    case MissionState.EXPIRED:
      return "期限切れ";
    default:
      return "進行中";
  }
}

function badgeTierLabel(tier: BadgeTier): string {
  switch (tier) {
    case BadgeTier.BRONZE:
      return "ブロンズ";
    case BadgeTier.SILVER:
      return "シルバー";
    case BadgeTier.GOLD:
      return "ゴールド";
    default:
      return "";
  }
}

function badgeRarityLabel(rarity: BadgeRarity): string {
  switch (rarity) {
    case BadgeRarity.COMMON:
      return "コモン";
    case BadgeRarity.UNCOMMON:
      return "アンコモン";
    case BadgeRarity.RARE:
      return "レア";
    case BadgeRarity.EPIC:
      return "エピック";
    case BadgeRarity.LEGENDARY:
      return "レジェンド";
    default:
      return "";
  }
}

function formatOwnerShare(share: number): string {
  if (!Number.isFinite(share) || share <= 0) return "";
  const pct = share * 100;
  if (pct >= 10) return `${Math.round(pct)}%`;
  if (pct >= 0.1) return `${pct.toFixed(1)}%`;
  return "<0.1%";
}

function streakStateKey(state: StreakState): string {
  switch (state) {
    case StreakState.ACTIVE:
      return "active";
    case StreakState.EXPIRING:
      return "expiring";
    case StreakState.LOST:
      return "lost";
    default:
      return "none";
  }
}

function streakStateLabel(state: StreakState): string {
  switch (state) {
    case StreakState.ACTIVE:
      return "継続中";
    case StreakState.EXPIRING:
      return "まもなく終了";
    case StreakState.LOST:
      return "途切れ（復活可能）";
    default:
      return "なし";
  }
}

function streakTurnKey(turn: StreakTurn): string {
  switch (turn) {
    case StreakTurn.MINE:
      return "mine";
    case StreakTurn.THEIRS:
      return "theirs";
    case StreakTurn.BOTH:
      return "both";
    case StreakTurn.NONE:
      return "done";
    default:
      return "none";
  }
}

function streakTurnLabel(state: StreakState, turn: StreakTurn, friendName: string): string {
  if (state === StreakState.LOST) return "24時間以内ならコインで復活できます";
  if (state === StreakState.EXPIRING) return "まもなく期限！今すぐやり取りしよう";
  if (state !== StreakState.ACTIVE) return "";
  switch (turn) {
    case StreakTurn.MINE:
      return "あなたの番です（メッセージやスタンプを送ろう）";
    case StreakTurn.THEIRS:
      return `${friendName || "ともだち"}の返信待ち`;
    case StreakTurn.BOTH:
      return "お互いに今日のやり取りがまだです";
    case StreakTurn.NONE:
      return "今日の分は達成済み";
    default:
      return "";
  }
}

function userDisplayName(user?: UserSummary | null): string {
  if (!user) return "ともだち";
  if (user.displayName.trim()) return user.displayName.trim();
  if (user.handle.trim()) return `@${user.handle.trim()}`;
  return "ともだち";
}

function toMissionItem(m: Mission, rerollsLeft: number, idx: number): QuestMissionItem {
  const id = m.id.trim() || m.key.trim() || `mission_${idx}`;
  const key = m.key.trim() || id;
  const progress = safeInt(m.progress);
  const target = safeInt(m.target);
  const state = m.state;
  const isDone = state === MissionState.COMPLETED || state === MissionState.CLAIMED;
  const fraction = isDone ? 1 : clampFraction(progress, target);
  const title = pickText(m.title) || key;
  const description = pickText(m.description);

  return {
    id,
    key,
    period: missionPeriodKey(m.period),
    periodLabel: missionPeriodLabel(m.period),
    difficulty: missionDifficultyKey(m.difficulty),
    difficultyLabel: missionDifficultyLabel(m.difficulty),
    title,
    description,
    emoji: m.emoji || "🎯",
    progress,
    target,
    progressPercent: toPercent(fraction),
    progressFraction: fraction,
    state: missionStateKey(state),
    stateLabel: missionStateLabel(state),
    rewardCoins: safeInt(m.reward?.coins),
    rewardXp: safeInt(m.reward?.xp),
    rewardBadgeKey: m.reward?.badge?.key ?? "",
    rewardBadgeEmoji: m.reward?.badge?.emoji ?? "",
    periodStart: m.periodStart ?? "",
    endsAtLabel: formatRelativeDate(timestampToEpochMs(m.endsAt)),
    rerolled: Boolean(m.rerolled),
    path: normalizeMissionPath(m.path ?? ""),
    canClaim: state === MissionState.COMPLETED,
    canReroll: state === MissionState.ACTIVE && rerollsLeft > 0,
  };
}

function toBadgeItem(
  b: Badge,
  familyKey: string,
  familyName: string,
  familyEmoji: string,
  showcaseKeys: ReadonlySet<string>,
  activeTitleKey: string,
  idx: number,
): QuestBadgeItem {
  const key = b.key.trim() || `${familyKey || "badge"}_${idx}`;
  const hiddenSecret = Boolean(b.secret && !b.owned);
  const rawName = pickText(b.name);
  const name = hiddenSecret ? "シークレットバッジ" : rawName || key;
  const rawDesc = pickText(b.description);
  const description = hiddenSecret ? "条件を達成すると詳細が解放されます。" : rawDesc;
  const progress = safeInt(b.progress);
  const target = safeInt(b.target);
  const fraction = b.owned ? 1 : clampFraction(progress, target);

  return {
    id: key,
    key,
    familyKey: b.family || familyKey,
    familyName,
    familyEmoji,
    line: b.line ?? "",
    tier: safeInt(b.tier),
    tierLabel: hiddenSecret ? "" : badgeTierLabel(b.tier),
    name,
    description,
    emoji: hiddenSecret ? "❓" : b.emoji || "🏅",
    secret: Boolean(b.secret),
    hiddenSecret,
    titleText: hiddenSecret ? "" : pickText(b.title),
    rarity: safeInt(b.rarity),
    rarityLabel: hiddenSecret ? "" : badgeRarityLabel(b.rarity),
    ownerShareLabel: hiddenSecret ? "" : formatOwnerShare(b.ownerShare),
    owned: Boolean(b.owned),
    earnedAtLabel: formatRelativeDate(timestampToEpochMs(b.earnedAt)),
    progress,
    target,
    progressPercent: toPercent(fraction),
    progressFraction: fraction,
    times: safeInt(b.times),
    equipped: showcaseKeys.has(key),
    wearingTitle: activeTitleKey !== "" && activeTitleKey === key,
  };
}

function toStreakItem(s: Streak, idx: number): QuestStreakItem {
  const friend = s.friend;
  const friendName = userDisplayName(friend);
  const friendUserId = friend?.id?.trim() || friend?.handle?.trim() || `streak_${idx}`;
  const days = safeInt(s.days);
  const nextMilestone = safeInt(s.nextMilestone);
  const prevMilestone = STREAK_MILESTONES.filter((m) => m <= days).at(-1) ?? 0;
  const milestoneFraction =
    nextMilestone > prevMilestone
      ? clampFraction(days - prevMilestone, nextMilestone - prevMilestone)
      : 0;
  const restorableUntilMs = timestampToEpochMs(s.restorableUntil);

  return {
    friendUserId,
    friendHandle: friend?.handle ?? "",
    friendDisplayName: friendName,
    friendAvatarUrl: friend?.avatar?.url ?? "",
    days,
    bestDays: safeInt(s.bestDays),
    state: streakStateKey(s.state),
    stateLabel: streakStateLabel(s.state),
    waitingOn: streakTurnKey(s.waitingOn),
    turnLabel: streakTurnLabel(s.state, s.waitingOn, friendName),
    nextMilestone,
    milestoneLeft: nextMilestone > 0 ? Math.max(0, nextMilestone - days) : 0,
    milestonePercent: toPercent(milestoneFraction),
    milestoneFraction,
    startedOn: s.startedOn ?? "",
    lostDays: safeInt(s.lostDays),
    expiresAtLabel: formatRelativeDate(timestampToEpochMs(s.expiresAt)),
    restorableUntilMs,
    restorableUntilLabel: formatRelativeDate(restorableUntilMs),
  };
}

function cacheMissions(missions: ReadonlyArray<Mission>): void {
  runtimeState.missionsById.clear();
  const ids: string[] = [];
  for (const m of missions) {
    if (m.id) {
      runtimeState.missionsById.set(m.id, m);
      ids.push(m.id);
    }
    if (m.key && !runtimeState.missionsById.has(m.key)) {
      runtimeState.missionsById.set(m.key, m);
    }
  }
  runtimeState.cachedMissionIds = ids;
}

function emptyDashboard(error = ""): QuestDashboardResult {
  return {
    level: 0,
    totalXp: 0,
    xpIntoLevel: 0,
    xpForNextLevel: 0,
    xpToNextLevel: 0,
    levelProgressPercent: 0,
    levelFraction: 0,
    xpToday: 0,
    activeDays: 0,
    badgeCount: 0,
    titleKey: "",
    titleText: "",
    todayLabel: "",
    dayResetsAtLabel: "",
    sources: [],
    currentStreakDays: 0,
    bestStreakDays: 0,
    activeStreakCount: 0,
    expiringStreakCount: 0,
    lostStreakCount: 0,
    restoreCostCoins: 0,
    restoreAvailable: false,
    restoreAvailableAgainOn: "",
    streaks: [],
    dailyClaimedCount: 0,
    dailyRequiredCount: 0,
    dailyBonusCoins: 0,
    dailyBonusXp: 0,
    dailyBonusGranted: false,
    rerollsLeft: 0,
    unclaimedCount: 0,
    claimableCount: 0,
    activeMissions: [],
    featuredBadges: [],
    error,
  };
}

export async function questLoadDashboard(
  _args: [number] | [number, boolean] | [],
  store: Store,
): Promise<QuestDashboardResult> {
  try {
    syncRuntimeAccount(store);
    const [progressRes, missionsRes, badgesRes, streaksRes] = await Promise.all([
      callAuthedUnary(store, QuestService.method.getProgress, {}),
      callAuthedUnary(store, MissionService.method.listMissions, {}),
      callAuthedUnary(store, BadgeService.method.listUserBadges, { userId: "" }),
      callAuthedUnary(store, StreakService.method.listStreaks, {
        page: { limit: 20, cursor: "" },
      }),
    ]);

    const progress = progressRes.progress;
    const lp = progress?.level;
    const level = safeInt(lp?.level);
    const totalXp = safeInt(lp?.totalXp);
    const xpIntoLevel = safeInt(lp?.xpIntoLevel);
    const xpForNextLevel = safeInt(lp?.xpForNextLevel);
    const xpToNextLevel = Math.max(0, xpForNextLevel - xpIntoLevel);
    const levelFraction = clampFraction(xpIntoLevel, xpForNextLevel);
    const xpToday = safeInt(progress?.xpToday);

    const sources: QuestXpSourceItem[] = (progress?.sources ?? []).map((sp, idx) => {
      const cap = safeInt(sp.source?.dailyCap);
      const earned = safeInt(sp.xpToday);
      const frac = cap > 0 ? clampFraction(earned, cap) : earned > 0 ? 1 : 0;
      return {
        key: sp.source?.key || `src_${idx}`,
        name: pickText(sp.source?.name) || sp.source?.key || "XP",
        emoji: sp.source?.emoji || "✨",
        xpToday: earned,
        dailyCap: cap,
        capped: Boolean(sp.capped),
        progressPercent: toPercent(frac),
        progressFraction: frac,
      };
    });

    const rerollsLeft = safeInt(missionsRes.rerollsLeft);
    const rawMissions: Mission[] = [
      ...(missionsRes.unclaimed ?? []),
      ...(missionsRes.daily ?? []),
      ...(missionsRes.weekly ? [missionsRes.weekly] : []),
    ];
    cacheMissions(rawMissions);

    const mappedMissions = rawMissions.map((m, i) => toMissionItem(m, rerollsLeft, i));
    const claimableCount = mappedMissions.filter((m) => m.canClaim).length;
    const activeMissions = [
      ...mappedMissions.filter((m) => m.canClaim),
      ...mappedMissions.filter((m) => m.state === "active"),
      ...mappedMissions.filter((m) => !m.canClaim && m.state !== "active"),
    ].slice(0, 5);

    const showcaseList = badgesRes.showcase ?? [];
    const earnedList = badgesRes.badges ?? [];
    const showcaseSet = new Set(showcaseList.map((b) => b.key).filter(Boolean));
    const activeTitleKey = badgesRes.title?.badgeKey ?? progress?.title?.badgeKey ?? "";
    const featuredRaw = showcaseList.length > 0 ? showcaseList : earnedList.slice(0, 5);
    const featuredBadges = featuredRaw
      .slice(0, 5)
      .map((b, i) => toBadgeItem(b, b.family, "", "", showcaseSet, activeTitleKey, i));

    const streakItems = (streaksRes.streaks ?? []).map(toStreakItem);
    const activeStreaks = streakItems.filter((s) => s.state === "active" || s.state === "expiring");
    const expiringStreaks = streakItems.filter((s) => s.state === "expiring");
    const lostStreaks = streakItems.filter((s) => s.state === "lost");
    const currentStreakDays = activeStreaks.reduce((acc, s) => Math.max(acc, s.days), 0);
    const bestStreakDays = streakItems.reduce(
      (acc, s) => Math.max(acc, s.bestDays, s.days),
      currentStreakDays,
    );

    runtimeState.level = level;
    runtimeState.xpToday = xpToday;
    runtimeState.showcaseKeys = [...showcaseSet];
    runtimeState.activeTitleBadgeKey = activeTitleKey;

    const badgeCount = Math.max(safeInt(progress?.badgeCount), earnedList.length);

    return {
      level,
      totalXp,
      xpIntoLevel,
      xpForNextLevel,
      xpToNextLevel,
      levelProgressPercent: toPercent(levelFraction),
      levelFraction,
      xpToday,
      activeDays: safeInt(progress?.activeDays),
      badgeCount,
      titleKey: activeTitleKey,
      titleText: pickText(progress?.title?.text) || pickText(badgesRes.title?.text),
      todayLabel: progress?.today ?? "",
      dayResetsAtLabel: formatRelativeDate(timestampToEpochMs(progress?.dayResetsAt)),
      sources,
      currentStreakDays,
      bestStreakDays,
      activeStreakCount: activeStreaks.length,
      expiringStreakCount: expiringStreaks.length,
      lostStreakCount: lostStreaks.length,
      restoreCostCoins: safeInt(streaksRes.restore?.costCoins),
      restoreAvailable: Boolean(streaksRes.restore?.available),
      restoreAvailableAgainOn: streaksRes.restore?.availableAgainOn ?? "",
      streaks: streakItems.slice(0, 5),
      dailyClaimedCount: safeInt(missionsRes.dailyBonus?.claimed),
      dailyRequiredCount: safeInt(missionsRes.dailyBonus?.required),
      dailyBonusCoins: safeInt(missionsRes.dailyBonus?.reward?.coins),
      dailyBonusXp: safeInt(missionsRes.dailyBonus?.reward?.xp),
      dailyBonusGranted: Boolean(missionsRes.dailyBonus?.granted),
      rerollsLeft,
      unclaimedCount: (missionsRes.unclaimed ?? []).length,
      claimableCount,
      activeMissions,
      featuredBadges,
      error: "",
    };
  } catch (error) {
    return emptyDashboard(questReadError(error));
  }
}

function emptyMissions(category: string, error = ""): QuestMissionsResult {
  return {
    category,
    missions: [],
    dailyCount: 0,
    weeklyCount: 0,
    eventCount: 0,
    claimableCount: 0,
    dailyClaimedCount: 0,
    dailyRequiredCount: 0,
    dailyBonusCoins: 0,
    dailyBonusXp: 0,
    dailyBonusGranted: false,
    rerollsLeft: 0,
    dailyResetsAtLabel: "",
    weeklyResetsAtLabel: "",
    seasonName: "",
    seasonXp: 0,
    seasonRank: 0,
    seasonEndsOn: "",
    error,
  };
}

export async function questLoadMissions(
  args: [number, string] | [number] | [],
  store: Store,
): Promise<QuestMissionsResult> {
  const rawCategory = (typeof args[1] === "string" ? args[1] : "daily").trim().toLowerCase();
  const category =
    rawCategory === "weekly" || rawCategory === "event" || rawCategory === "all"
      ? rawCategory
      : "daily";

  try {
    syncRuntimeAccount(store);
    const [res, seasonRes] = await Promise.all([
      callAuthedUnary(store, MissionService.method.listMissions, {}),
      callAuthedUnary(store, LeaderboardService.method.getSeason, {}).catch((err) => {
        if (isNotFoundRpc(err)) return null;
        throw err;
      }),
    ]);

    const rerollsLeft = safeInt(res.rerollsLeft);
    const dailyRaw = res.daily ?? [];
    const weeklyRaw = res.weekly ? [res.weekly] : [];
    const unclaimedRaw = res.unclaimed ?? [];

    const eventRaw = [
      ...unclaimedRaw,
      ...dailyRaw.filter(
        (m) => m.period === MissionPeriod.UNSPECIFIED || m.key.startsWith("event_"),
      ),
      ...weeklyRaw.filter(
        (m) => m.period === MissionPeriod.UNSPECIFIED || m.key.startsWith("event_"),
      ),
    ];

    cacheMissions([...unclaimedRaw, ...dailyRaw, ...weeklyRaw]);

    const dailyItems = dailyRaw
      .filter((m) => m.period !== MissionPeriod.UNSPECIFIED && !m.key.startsWith("event_"))
      .map((m, i) => toMissionItem(m, rerollsLeft, i));
    const weeklyItems = weeklyRaw
      .filter((m) => m.period !== MissionPeriod.UNSPECIFIED && !m.key.startsWith("event_"))
      .map((m, i) => toMissionItem(m, rerollsLeft, i));
    const eventItems = eventRaw.map((m, i) => toMissionItem(m, rerollsLeft, i));

    const allItems = [...eventItems, ...dailyItems, ...weeklyItems];
    const missions =
      category === "weekly"
        ? weeklyItems
        : category === "event"
          ? eventItems
          : category === "all"
            ? allItems
            : dailyItems;

    const season = seasonRes?.season;
    return {
      category,
      missions,
      dailyCount: dailyItems.length,
      weeklyCount: weeklyItems.length,
      eventCount: eventItems.length,
      claimableCount: allItems.filter((m) => m.canClaim).length,
      dailyClaimedCount: safeInt(res.dailyBonus?.claimed),
      dailyRequiredCount: safeInt(res.dailyBonus?.required),
      dailyBonusCoins: safeInt(res.dailyBonus?.reward?.coins),
      dailyBonusXp: safeInt(res.dailyBonus?.reward?.xp),
      dailyBonusGranted: Boolean(res.dailyBonus?.granted),
      rerollsLeft,
      dailyResetsAtLabel: formatRelativeDate(timestampToEpochMs(res.dailyResetsAt)),
      weeklyResetsAtLabel: formatRelativeDate(timestampToEpochMs(res.weeklyResetsAt)),
      seasonName: pickText(season?.name),
      seasonXp: safeInt(season?.xp),
      seasonRank: safeInt(season?.rank),
      seasonEndsOn: season?.endsOn ?? "",
      error: "",
    };
  } catch (error) {
    return emptyMissions(category, questReadError(error));
  }
}

export async function questClaimMission(
  args: [string] | [string, number],
  store: Store,
): Promise<QuestClaimResult> {
  const missionId = (args[0] ?? "").trim();
  if (!missionId) {
    return {
      ok: false,
      missionId: "",
      granted: false,
      rewardCoins: 0,
      rewardXp: 0,
      bonusCoins: 0,
      bonusXp: 0,
      unlockedBadgeKey: "",
      unlockedBadgeName: "",
      newLevel: 0,
      newTotalXp: 0,
      dailyClaimed: 0,
      dailyRequired: 0,
      dailyBonusGranted: false,
      message: "",
      error: "ミッションIDが指定されていません。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, MissionService.method.claimMission, { missionId });
    const rewardCoins = safeInt(res.reward?.coins);
    const rewardXp = safeInt(res.reward?.xp);
    const bonusCoins = safeInt(res.bonus?.coins);
    const bonusXp = safeInt(res.bonus?.xp);
    const totalCoins = rewardCoins + bonusCoins;
    const totalXp = rewardXp + bonusXp;
    const unlockedBadgeKey = res.reward?.badge?.key ?? res.bonus?.badge?.key ?? "";
    const unlockedBadgeName = pickText(res.reward?.badge?.name) || pickText(res.bonus?.badge?.name);
    const newLevel = safeInt(res.progress?.level?.level);
    const newTotalXp = safeInt(res.progress?.level?.totalXp);
    if (newLevel > 0) runtimeState.level = newLevel;
    if (res.progress) runtimeState.xpToday = safeInt(res.progress.xpToday);
    if (res.mission?.id) {
      runtimeState.missionsById.set(res.mission.id, res.mission);
    }

    const parts: string[] = [];
    if (totalCoins > 0) parts.push(`🪙${totalCoins}コイン`);
    if (totalXp > 0) parts.push(`+${totalXp} XP`);
    if (unlockedBadgeName) parts.push(`バッジ「${unlockedBadgeName}」`);
    const rewardSummary = parts.length > 0 ? `（${parts.join(" / ")}）` : "";
    const message = res.granted
      ? res.bonus
        ? `報酬とデイリーコンプリートボーナスを受け取りました！${rewardSummary}`
        : `報酬を受け取りました！${rewardSummary}`
      : "このミッションの報酬はすでに受取済みです。";

    return {
      ok: true,
      missionId: res.mission?.id || missionId,
      granted: Boolean(res.granted),
      rewardCoins,
      rewardXp,
      bonusCoins,
      bonusXp,
      unlockedBadgeKey,
      unlockedBadgeName,
      newLevel,
      newTotalXp,
      dailyClaimed: safeInt(res.dailyBonus?.claimed),
      dailyRequired: safeInt(res.dailyBonus?.required),
      dailyBonusGranted: Boolean(res.dailyBonus?.granted),
      message,
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      missionId,
      granted: false,
      rewardCoins: 0,
      rewardXp: 0,
      bonusCoins: 0,
      bonusXp: 0,
      unlockedBadgeKey: "",
      unlockedBadgeName: "",
      newLevel: 0,
      newTotalXp: 0,
      dailyClaimed: 0,
      dailyRequired: 0,
      dailyBonusGranted: false,
      message: "",
      error: questActionError(error),
    };
  }
}

export async function questRerollMission(args: [string], store: Store): Promise<QuestRerollResult> {
  const missionId = (args[0] ?? "").trim();
  if (!missionId) {
    return {
      ok: false,
      missionId: "",
      newTitle: "",
      rerollsLeft: 0,
      message: "",
      error: "ミッションIDが指定されていません。",
    };
  }
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, MissionService.method.rerollMission, { missionId });
    if (res.mission?.id) {
      runtimeState.missionsById.set(res.mission.id, res.mission);
    }
    const newTitle = pickText(res.mission?.title) || res.mission?.key || "";
    return {
      ok: true,
      missionId: res.mission?.id || missionId,
      newTitle,
      rerollsLeft: safeInt(res.rerollsLeft),
      message: newTitle
        ? `ミッションを「${newTitle}」に入れ替えました！`
        : "ミッションを入れ替えました！",
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      missionId,
      newTitle: "",
      rerollsLeft: 0,
      message: "",
      error: questActionError(error),
    };
  }
}

export async function questLoadBadges(
  args: [number, string] | [number] | [],
  store: Store,
): Promise<QuestBadgesResult> {
  const rawFilter = (typeof args[1] === "string" ? args[1] : "all").trim().toLowerCase();
  const filter = rawFilter === "earned" || rawFilter === "locked" ? rawFilter : "all";

  try {
    syncRuntimeAccount(store);
    const [catalogRes, userBadgesRes] = await Promise.all([
      callAuthedUnary(store, BadgeService.method.listBadgeCatalog, {}),
      callAuthedUnary(store, BadgeService.method.listUserBadges, { userId: "" }),
    ]);

    const showcaseList = userBadgesRes.showcase ?? [];
    const showcaseSet = new Set(showcaseList.map((b) => b.key).filter(Boolean));
    const activeTitleKey = userBadgesRes.title?.badgeKey ?? "";
    const activeTitleText = pickText(userBadgesRes.title?.text);

    runtimeState.showcaseKeys = [...showcaseSet];
    runtimeState.activeTitleBadgeKey = activeTitleKey;

    const allBadges: QuestBadgeItem[] = [];
    const families = catalogRes.families ?? [];
    if (families.length > 0) {
      for (const fam of families) {
        const famKey = fam.key ?? "";
        const famName = pickText(fam.name) || famKey;
        const famEmoji = fam.emoji || "🏅";
        for (let i = 0; i < (fam.badges ?? []).length; i += 1) {
          const badge = fam.badges[i];
          if (badge) {
            allBadges.push(
              toBadgeItem(badge, famKey, famName, famEmoji, showcaseSet, activeTitleKey, i),
            );
          }
        }
      }
    } else {
      const userEarned = userBadgesRes.badges ?? [];
      for (let i = 0; i < userEarned.length; i += 1) {
        const badge = userEarned[i];
        if (badge) {
          allBadges.push(toBadgeItem(badge, badge.family, "", "", showcaseSet, activeTitleKey, i));
        }
      }
    }

    const showcase = showcaseList.map((b, i) =>
      toBadgeItem(b, b.family, "", "", showcaseSet, activeTitleKey, i),
    );

    const badges =
      filter === "earned"
        ? allBadges.filter((b) => b.owned)
        : filter === "locked"
          ? allBadges.filter((b) => !b.owned)
          : allBadges;

    const ownedCount = Math.max(
      safeInt(catalogRes.ownedCount),
      allBadges.filter((b) => b.owned).length,
    );
    const totalCount = Math.max(safeInt(catalogRes.totalCount), allBadges.length);

    return {
      filter,
      ownedCount,
      totalCount,
      showcaseCount: showcaseList.length,
      maxShowcase: MAX_SHOWCASE_SIZE,
      activeTitleKey,
      activeTitleText,
      showcase,
      badges,
      error: "",
    };
  } catch (error) {
    return {
      filter,
      ownedCount: 0,
      totalCount: 0,
      showcaseCount: 0,
      maxShowcase: MAX_SHOWCASE_SIZE,
      activeTitleKey: "",
      activeTitleText: "",
      showcase: [],
      badges: [],
      error: questReadError(error),
    };
  }
}

export async function questToggleBadgeEquip(
  args: [string, boolean] | [string],
  store: Store,
): Promise<QuestBadgeEquipResult> {
  const badgeKey = (args[0] ?? "").trim();
  const desiredEquip = typeof args[1] === "boolean" ? args[1] : undefined;
  if (!badgeKey) {
    return {
      ok: false,
      badgeKey: "",
      equipped: false,
      showcaseCount: 0,
      message: "",
      error: "バッジキーが指定されていません。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const userRes = await callAuthedUnary(store, BadgeService.method.listUserBadges, {
      userId: "",
    });
    const currentKeys = (userRes.showcase ?? []).map((b) => b.key).filter(Boolean);
    const currentlyEquipped = currentKeys.includes(badgeKey);
    const nextEquip = desiredEquip !== undefined ? desiredEquip : !currentlyEquipped;

    let nextKeys = currentKeys;
    if (nextEquip && !currentlyEquipped) {
      if (currentKeys.length >= MAX_SHOWCASE_SIZE) {
        return {
          ok: false,
          badgeKey,
          equipped: false,
          showcaseCount: currentKeys.length,
          message: "",
          error: `ショーケースに飾れるバッジは最大${MAX_SHOWCASE_SIZE}個までです。外してから追加してください。`,
        };
      }
      nextKeys = [...currentKeys, badgeKey];
    } else if (!nextEquip && currentlyEquipped) {
      nextKeys = currentKeys.filter((k) => k !== badgeKey);
    }

    const setRes = await callAuthedUnary(store, BadgeService.method.setShowcase, {
      badgeKeys: nextKeys,
    });
    const updatedKeys =
      (setRes.showcase ?? []).length > 0 || nextKeys.length === 0
        ? (setRes.showcase ?? []).map((b) => b.key).filter(Boolean)
        : nextKeys;
    runtimeState.showcaseKeys = updatedKeys;

    return {
      ok: true,
      badgeKey,
      equipped: nextEquip,
      showcaseCount: updatedKeys.length,
      message: nextEquip
        ? "プロフィールにバッジを飾りました！"
        : "ショーケースからバッジを外しました。",
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      badgeKey,
      equipped: false,
      showcaseCount: runtimeState.showcaseKeys.length,
      message: "",
      error: questActionError(error),
    };
  }
}

export async function questToggleBadgeTitle(
  args: [string, boolean] | [string],
  store: Store,
): Promise<QuestBadgeTitleResult> {
  const badgeKey = (args[0] ?? "").trim();
  const desiredWear = typeof args[1] === "boolean" ? args[1] : undefined;
  if (!badgeKey) {
    return {
      ok: false,
      badgeKey: "",
      titleText: "",
      wearing: false,
      message: "",
      error: "バッジキーが指定されていません。",
    };
  }

  try {
    syncRuntimeAccount(store);
    let nextKey = badgeKey;
    if (desiredWear === false) {
      nextKey = "";
    } else if (desiredWear === undefined) {
      const userRes = await callAuthedUnary(store, BadgeService.method.listUserBadges, {
        userId: "",
      });
      if (userRes.title?.badgeKey === badgeKey) {
        nextKey = "";
      }
    }

    const res = await callAuthedUnary(store, BadgeService.method.setTitle, { badgeKey: nextKey });
    const titleKey = res.title?.badgeKey ?? nextKey;
    const titleText = pickText(res.title?.text);
    const wearing = nextKey !== "";
    runtimeState.activeTitleBadgeKey = wearing ? titleKey : "";

    return {
      ok: true,
      badgeKey: wearing ? titleKey : "",
      titleText,
      wearing,
      message: wearing
        ? titleText
          ? `称号「${titleText}」を設定しました！`
          : "称号を設定しました！"
        : "称号を外しました。",
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      badgeKey,
      titleText: "",
      wearing: false,
      message: "",
      error: questActionError(error),
    };
  }
}

function normalizeScope(raw: string): "friends" | "global" | "streak" {
  const s = raw.trim().toLowerCase();
  if (s === "global" || s === "streak") return s;
  return "friends";
}

function normalizePeriod(
  raw: string,
  scope: "friends" | "global" | "streak",
): "week" | "season" | "all_time" {
  const p = raw.trim().toLowerCase();
  if (p === "week" || p === "season" || p === "all_time") return p;
  if (scope === "friends") return "week";
  return "all_time";
}

function toProtoPeriod(period: "week" | "season" | "all_time"): LeaderboardPeriod {
  switch (period) {
    case "week":
      return LeaderboardPeriod.WEEK;
    case "season":
      return LeaderboardPeriod.SEASON;
    default:
      return LeaderboardPeriod.ALL_TIME;
  }
}

function rankMarkFor(rank: number): string {
  if (rank <= 0) return "–";
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return String(rank);
}

function toLeaderboardEntryItem(
  entry: LeaderboardEntry,
  unitLabel: string,
  idx: number,
): QuestLeaderboardEntryItem {
  const user = entry.user;
  const rank = safeInt(entry.rank);
  const userId = user?.id?.trim() || user?.handle?.trim() || `lb_${rank}_${idx}`;
  return {
    rank,
    rankMark: rankMarkFor(rank),
    userId,
    handle: user?.handle ?? "",
    displayName: userDisplayName(user),
    avatarUrl: user?.avatar?.url ?? "",
    value: safeInt(entry.value),
    me: Boolean(entry.me),
    level: safeInt(entry.level),
    titleText: pickText(entry.title?.text),
    unitLabel,
  };
}

function computeSeasonStanding(season?: Season): string {
  if (!season || safeInt(season.badgeRank) <= 0) return "noContest";
  const rank = safeInt(season.rank);
  if (rank > 0 && rank <= safeInt(season.badgeRank)) return "winning";
  return "chasing";
}

export async function questLoadLeaderboard(
  args:
    | [number, string, string, boolean]
    | [number, string, string]
    | [number, string]
    | [number]
    | [],
  store: Store,
): Promise<QuestLeaderboardResult> {
  const requestedScope = normalizeScope(typeof args[1] === "string" ? args[1] : "friends");
  const isMinor = args[3] === true;
  const minorRestricted = isMinor && requestedScope === "global";
  const effectiveScope: "friends" | "global" | "streak" = minorRestricted
    ? "friends"
    : requestedScope;
  const period = normalizePeriod(typeof args[2] === "string" ? args[2] : "", effectiveScope);

  try {
    syncRuntimeAccount(store);
    runtimeState.lastLeaderboardScope = effectiveScope;

    const [boardsRes, seasonRes] = await Promise.all([
      callAuthedUnary(store, LeaderboardService.method.listLeaderboards, {}).catch((err) => {
        if (isNotFoundRpc(err)) return null;
        throw err;
      }),
      callAuthedUnary(store, LeaderboardService.method.getSeason, {}).catch((err) => {
        if (isNotFoundRpc(err)) return null;
        throw err;
      }),
    ]);

    const boards = boardsRes?.boards ?? [];
    const hasGlobalBoard = boards.some((b) => b.key === "global");
    const targetBoard =
      effectiveScope === "streak"
        ? "streak"
        : effectiveScope === "global" && hasGlobalBoard
          ? "global"
          : (boards.find((b) => b.key !== "streak")?.key ?? "xp");

    const protoPeriod = toProtoPeriod(period);
    const lbRes = await callAuthedUnary(store, LeaderboardService.method.getLeaderboard, {
      board: targetBoard,
      period: protoPeriod,
      limit: 50,
    });

    const boardMeta = lbRes.board ?? boards.find((b) => b.key === targetBoard);
    const unitLabel = pickText(boardMeta?.unit) || (effectiveScope === "streak" ? "日" : "XP");
    const boardName =
      pickText(boardMeta?.name) ||
      (effectiveScope === "streak"
        ? "ストリークランキング"
        : effectiveScope === "global"
          ? "全体ランキング"
          : "ともだちランキング");
    const boardEmoji = boardMeta?.emoji || (effectiveScope === "streak" ? "🔥" : "🏆");

    const rawEntries = lbRes.entries ?? [];
    const items = rawEntries.map((e, i) => toLeaderboardEntryItem(e, unitLabel, i));
    if (lbRes.me?.user && !items.some((e) => e.me)) {
      items.push(toLeaderboardEntryItem(lbRes.me, unitLabel, items.length));
    }

    const meItem = items.find((e) => e.me);
    const meRank = meItem ? meItem.rank : safeInt(lbRes.me?.rank);
    const meValue = meItem ? meItem.value : safeInt(lbRes.me?.value);
    const meDisplayName = meItem ? meItem.displayName : userDisplayName(lbRes.me?.user);

    const season = seasonRes?.season;
    return {
      scope: requestedScope,
      effectiveScope,
      period,
      minorRestricted,
      boardKey: boardMeta?.key || targetBoard,
      boardName,
      boardEmoji,
      unitLabel,
      periodStart: lbRes.periodStart ?? "",
      periodEnd: lbRes.periodEnd ?? "",
      rankedCount: Math.max(safeInt(lbRes.rankedCount), items.length),
      meRank,
      meValue,
      meDisplayName,
      seasonName: pickText(season?.name),
      seasonStartsOn: season?.startsOn ?? "",
      seasonEndsOn: season?.endsOn ?? "",
      seasonXp: safeInt(season?.xp),
      seasonRank: safeInt(season?.rank),
      seasonGroupSize: safeInt(season?.groupSize),
      seasonBadgeRank: safeInt(season?.badgeRank),
      seasonBadgeKey: season?.badge?.key ?? "",
      seasonBadgeName: pickText(season?.badge?.name),
      seasonStanding: computeSeasonStanding(season),
      entries: items,
      error: "",
    };
  } catch (error) {
    return {
      scope: requestedScope,
      effectiveScope,
      period,
      minorRestricted,
      boardKey: effectiveScope === "streak" ? "streak" : "xp",
      boardName: "",
      boardEmoji: "🏆",
      unitLabel: effectiveScope === "streak" ? "日" : "XP",
      periodStart: "",
      periodEnd: "",
      rankedCount: 0,
      meRank: 0,
      meValue: 0,
      meDisplayName: "",
      seasonName: "",
      seasonStartsOn: "",
      seasonEndsOn: "",
      seasonXp: 0,
      seasonRank: 0,
      seasonGroupSize: 0,
      seasonBadgeRank: 0,
      seasonBadgeKey: "",
      seasonBadgeName: "",
      seasonStanding: "noContest",
      entries: [],
      error: questReadError(error),
    };
  }
}

function emptyDetail(id = "", error = ""): QuestDetailResult {
  return {
    found: false,
    itemKind: "",
    id,
    key: id,
    title: "",
    subtitle: "",
    description: "",
    emoji: "🎯",
    categoryLabel: "",
    badgeTierLabel: "",
    badgeRarityLabel: "",
    ownerShareLabel: "",
    unlockTitleText: "",
    owned: false,
    equipped: false,
    wearingTitle: false,
    showcaseCount: 0,
    maxShowcase: MAX_SHOWCASE_SIZE,
    secret: false,
    hiddenSecret: false,
    earnedAtLabel: "",
    timesEarned: 0,
    missionPeriod: "",
    missionDifficultyLabel: "",
    missionState: "",
    missionStateLabel: "",
    missionPath: "",
    endsAtLabel: "",
    rerolled: false,
    rewardCoins: 0,
    rewardXp: 0,
    rewardBadgeKey: "",
    progress: 0,
    target: 0,
    progressPercent: 0,
    progressFraction: 0,
    canClaim: false,
    canReroll: false,
    canEquip: false,
    canWearTitle: false,
    friendOwnerCount: 0,
    friendOwners: [],
    error,
  };
}

export async function questLoadDetail(
  args: [number, string] | [string],
  store: Store,
): Promise<QuestDetailResult> {
  const rawArg = typeof args[1] === "string" ? args[1] : typeof args[0] === "string" ? args[0] : "";
  const rawId = rawArg.trim();
  if (!rawId) {
    return emptyDetail("", "アイテムIDが指定されていません。");
  }

  let explicitKind: "badge" | "mission" | "" = "";
  let cleanId = rawId;
  if (rawId.startsWith("badge:")) {
    explicitKind = "badge";
    cleanId = rawId.slice("badge:".length).trim();
  } else if (rawId.startsWith("mission:")) {
    explicitKind = "mission";
    cleanId = rawId.slice("mission:".length).trim();
  }

  if (!cleanId) {
    return emptyDetail(rawId, "アイテムIDが指定されていません。");
  }

  try {
    syncRuntimeAccount(store);

    if (explicitKind !== "mission") {
      try {
        const [badgeRes, userBadgesRes] = await Promise.all([
          callAuthedUnary(store, BadgeService.method.getBadge, { key: cleanId }),
          callAuthedUnary(store, BadgeService.method.listUserBadges, { userId: "" }).catch(
            (err) => {
              if (isNotFoundRpc(err)) return null;
              throw err;
            },
          ),
        ]);

        const badge = badgeRes.badge;
        if (badge?.key) {
          const showcaseList = userBadgesRes?.showcase ?? [];
          const showcaseSet = new Set(showcaseList.map((b) => b.key).filter(Boolean));
          const activeTitleKey = userBadgesRes?.title?.badgeKey ?? "";
          if (userBadgesRes) {
            runtimeState.showcaseKeys = [...showcaseSet];
            runtimeState.activeTitleBadgeKey = activeTitleKey;
          }
          const item = toBadgeItem(
            badge,
            badge.family,
            badge.family,
            "",
            showcaseSet,
            activeTitleKey,
            0,
          );
          const friendOwners: QuestFriendOwnerItem[] = (badgeRes.friendOwners ?? []).map(
            (u, idx) => ({
              userId: u.id || u.handle || `fo_${idx}`,
              handle: u.handle ?? "",
              displayName: userDisplayName(u),
              avatarUrl: u.avatar?.url ?? "",
            }),
          );
          const subtitleParts = [item.tierLabel, item.rarityLabel].filter(Boolean);
          return {
            found: true,
            itemKind: "badge",
            id: item.key,
            key: item.key,
            title: item.name,
            subtitle: subtitleParts.join(" · "),
            description: item.description,
            emoji: item.emoji,
            categoryLabel: item.familyName || "バッジ",
            badgeTierLabel: item.tierLabel,
            badgeRarityLabel: item.rarityLabel,
            ownerShareLabel: item.ownerShareLabel,
            unlockTitleText: item.titleText,
            owned: item.owned,
            equipped: item.equipped,
            wearingTitle: item.wearingTitle,
            showcaseCount: showcaseList.length,
            maxShowcase: MAX_SHOWCASE_SIZE,
            secret: item.secret,
            hiddenSecret: item.hiddenSecret,
            earnedAtLabel: item.earnedAtLabel,
            timesEarned: item.times,
            missionPeriod: "",
            missionDifficultyLabel: "",
            missionState: "",
            missionStateLabel: "",
            missionPath: "",
            endsAtLabel: "",
            rerolled: false,
            rewardCoins: 0,
            rewardXp: 0,
            rewardBadgeKey: "",
            progress: item.progress,
            target: item.target,
            progressPercent: item.progressPercent,
            progressFraction: item.progressFraction,
            canClaim: false,
            canReroll: false,
            canEquip: item.owned && !item.hiddenSecret,
            canWearTitle: item.owned && !item.hiddenSecret && item.titleText !== "",
            friendOwnerCount: Math.max(safeInt(badgeRes.friendOwnerCount), friendOwners.length),
            friendOwners,
            error: "",
          };
        }
      } catch (err) {
        if (explicitKind === "badge" || !isNotFoundRpc(err)) {
          throw err;
        }
      }
    }

    const missionsRes = await callAuthedUnary(store, MissionService.method.listMissions, {});
    const rerollsLeft = safeInt(missionsRes.rerollsLeft);
    const allRaw: Mission[] = [
      ...(missionsRes.unclaimed ?? []),
      ...(missionsRes.daily ?? []),
      ...(missionsRes.weekly ? [missionsRes.weekly] : []),
    ];
    cacheMissions(allRaw);
    const matched =
      allRaw.find((m) => m.id === cleanId || m.key === cleanId) ??
      runtimeState.missionsById.get(cleanId);

    if (!matched) {
      return emptyDetail(cleanId, "");
    }

    const item = toMissionItem(matched, rerollsLeft, 0);
    const subtitleParts = [item.periodLabel, item.difficultyLabel].filter(Boolean);
    return {
      found: true,
      itemKind: "mission",
      id: item.id,
      key: item.key,
      title: item.title,
      subtitle: subtitleParts.join(" · "),
      description: item.description,
      emoji: item.emoji,
      categoryLabel: item.periodLabel,
      badgeTierLabel: "",
      badgeRarityLabel: "",
      ownerShareLabel: "",
      unlockTitleText: "",
      owned: item.state === "claimed",
      equipped: false,
      wearingTitle: false,
      showcaseCount: 0,
      maxShowcase: MAX_SHOWCASE_SIZE,
      secret: false,
      hiddenSecret: false,
      earnedAtLabel: "",
      timesEarned: 0,
      missionPeriod: item.period,
      missionDifficultyLabel: item.difficultyLabel,
      missionState: item.state,
      missionStateLabel: item.stateLabel,
      missionPath: item.path,
      endsAtLabel: item.endsAtLabel,
      rerolled: item.rerolled,
      rewardCoins: item.rewardCoins,
      rewardXp: item.rewardXp,
      rewardBadgeKey: item.rewardBadgeKey,
      progress: item.progress,
      target: item.target,
      progressPercent: item.progressPercent,
      progressFraction: item.progressFraction,
      canClaim: item.canClaim,
      canReroll: item.canReroll,
      canEquip: false,
      canWearTitle: false,
      friendOwnerCount: 0,
      friendOwners: [],
      error: "",
    };
  } catch (error) {
    return emptyDetail(cleanId, questReadError(error));
  }
}

export async function questRestoreStreak(
  args: [string],
  store: Store,
): Promise<QuestRestoreStreakResult> {
  const userId = (args[0] ?? "").trim();
  if (!userId) {
    return {
      ok: false,
      userId: "",
      days: 0,
      coinsSpent: 0,
      message: "",
      error: "ユーザーIDが指定されていません。",
    };
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, StreakService.method.restoreStreak, { userId });
    const days = safeInt(res.streak?.days);
    const coinsSpent = safeInt(res.coinsSpent);
    const friendName = userDisplayName(res.streak?.friend);
    const message =
      days > 0
        ? `${friendName}との${days}日連続ストリークを復活しました！`
        : "ストリークを復活しました！";
    return {
      ok: true,
      userId,
      days,
      coinsSpent,
      message,
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      userId,
      days: 0,
      coinsSpent: 0,
      message: "",
      error: questActionError(error),
    };
  }
}

export const questHandlers = {
  questLoadDashboard,
  questLoadMissions,
  questClaimMission,
  questRerollMission,
  questLoadBadges,
  questToggleBadgeEquip,
  questToggleBadgeTitle,
  questLoadLeaderboard,
  questLoadDetail,
  questRestoreStreak,
} as const;
