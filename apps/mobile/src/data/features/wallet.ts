import type { Store } from "../../../app.contract.d.ts";
import { AccountService } from "../../../gen/tokuly/identity/v1/identity_pb.ts";
import { type Gift, type GiftTier, LiveGiftService } from "../../../gen/tokuly/live/v1/live_pb.ts";
import { ChannelService } from "../../../gen/tokuly/video/v1/video_pb.ts";
import {
  type Balance,
  type CoinPackage,
  type DailyBonus,
  EarningsBucket,
  EarningsService,
  EntryKind,
  LedgerAccount,
  type LedgerEntry,
  PackageBadge,
  PayoutMethod,
  type PayoutRequest,
  PayoutStatus,
  type PayoutTerms,
  type Purchase,
  PurchaseStatus,
  type SpendingLimit,
  WalletService,
} from "../../../gen/tokuly/wallet/v1/wallet_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  type AuthContext,
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget, registerForgetUser } from "../lifecycle.ts";

const PASS_STORE_PREFIX = "tokuly_wallet_pass_v1:";
const PAYOUT_ACCOUNT_STORE_PREFIX = "tokuly_wallet_payout_acc_v1:";
const DEFAULT_PAGE_SIZE = 30;
const MAX_PAYOUT_COINS = 100_000_000;
const PAYOUT_TEXT_MAX = 500;
const GIFT_MESSAGE_MAX = 200;
const MAX_SPENDING_LIMIT_YEN = 100_000_000;

export interface WalletBalanceInfo {
  coins: number;
  coinsLabel: string;
  earnings: number;
  earningsLabel: string;
  revision: number;
}

export interface WalletDailyBonusInfo {
  available: boolean;
  claimable: boolean;
  streak: number;
  nextCoins: number;
  nextCycleDay: number;
  nextClaimAtMs: number;
  nextClaimAtLabel: string;
  cycle: number[];
  longestStreak: number;
  totalClaims: number;
}

export interface WalletSpendingLimitInfo {
  hasCeiling: boolean;
  ceilingYen: number;
  hasOwnLimit: boolean;
  ownLimitYen: number;
  hasLimit: boolean;
  limitYen: number;
  spentYen: number;
  remainingYen: number;
  usagePercent: number;
  resetsAtMs: number;
  resetsAtLabel: string;
  summaryLabel: string;
}

export interface WalletCoinPackageItem {
  id: string;
  sku: string;
  coins: number;
  bonusCoins: number;
  totalCoins: number;
  priceMinor: number;
  currency: string;
  priceLabel: string;
  badge: string;
  badgeLabel: string;
  sortOrder: number;
  availableUntilLabel: string;
  overLimit: boolean;
}

export interface WalletPurchaseItem {
  id: string;
  status: string;
  statusLabel: string;
  packageId: string;
  sku: string;
  coins: number;
  bonusCoins: number;
  totalCoins: number;
  priceMinor: number;
  currency: string;
  priceLabel: string;
  provider: string;
  providerLabel: string;
  checkoutUrl: string;
  failureReason: string;
  createdAtMs: number;
  createdAtLabel: string;
  completedAtLabel: string;
  isPending: boolean;
}

export interface WalletPassPlanItem {
  id: string;
  name: string;
  badge: string;
  priceLabel: string;
  priceMinor: number;
  currency: string;
  billingCycleLabel: string;
  monthlyBonusCoins: number;
  summary: string;
  perks: string[];
  isCurrent: boolean;
  serverPackageId: string;
}

export interface WalletPassStatusData {
  active: boolean;
  planId: string;
  planName: string;
  status: string;
  statusLabel: string;
  autoRenew: boolean;
  renewsAtMs: number;
  renewsAtLabel: string;
  perks: string[];
  plans: WalletPassPlanItem[];
  balance: WalletBalanceInfo;
  limit: WalletSpendingLimitInfo;
  packages: WalletCoinPackageItem[];
  providers: string[];
  recentPurchases: WalletPurchaseItem[];
  minorBlocked: boolean;
  minorNotice: string;
  error: string;
}

export interface WalletLedgerItem {
  id: string;
  kind: string;
  kindLabel: string;
  reason: string;
  description: string;
  coinsDelta: number;
  earningsDelta: number;
  deltaLabel: string;
  isPositive: boolean;
  isEarnings: boolean;
  amount: number;
  fee: number;
  counterpartHandle: string;
  counterpartName: string;
  counterpartHidden: boolean;
  refunded: boolean;
  refundOfEntryId: string;
  memoSummary: string;
  createdAtMs: number;
  createdAtLabel: string;
}

export interface WalletEarningsByReasonItem {
  reason: string;
  label: string;
  gross: number;
  fee: number;
  net: number;
  count: number;
  sharePercent: number;
}

export interface WalletEarningsSeriesItem {
  periodStartMs: number;
  periodLabel: string;
  gross: number;
  fee: number;
  net: number;
  count: number;
}

export interface WalletPayoutTermsInfo {
  minCoins: number;
  currency: string;
  minorPer100Coins: number;
  rateLabel: string;
  platformFeePercent: number;
  termsLabel: string;
}

export interface WalletPayoutRequestItem {
  id: string;
  status: string;
  statusLabel: string;
  coins: number;
  payoutMinor: number;
  currency: string;
  payoutLabel: string;
  method: number;
  methodKey: string;
  methodLabel: string;
  destination: string;
  note: string;
  reviewNote: string;
  paymentReference: string;
  createdAtMs: number;
  createdAtLabel: string;
  reviewedAtLabel: string;
  paidAtLabel: string;
  canCancel: boolean;
}

export interface WalletPayoutAccountInfo {
  configured: boolean;
  method: number;
  methodKey: string;
  methodLabel: string;
  destination: string;
  note: string;
  updatedAtLabel: string;
}

export interface WalletEarningsSummaryData {
  available: number;
  pendingPayout: number;
  lifetimeEarned: number;
  lifetimePaidOut: number;
  periodGross: number;
  periodFee: number;
  periodNet: number;
  periodCount: number;
  range: string;
  terms: WalletPayoutTermsInfo;
  byReason: WalletEarningsByReasonItem[];
  series: WalletEarningsSeriesItem[];
  hasOpenRequest: boolean;
  canRequestPayout: boolean;
  coinsToMinimum: number;
  progressPercent: number;
}

export interface WalletHomeData {
  balance: WalletBalanceInfo;
  bonus: WalletDailyBonusInfo;
  limit: WalletSpendingLimitInfo;
  passActive: boolean;
  passPlanName: string;
  passStatusLabel: string;
  earningsAvailable: number;
  earningsPendingPayout: number;
  earningsLifetimeEarned: number;
  minPayoutCoins: number;
  featuredPackages: WalletCoinPackageItem[];
  recentEntries: WalletLedgerItem[];
  minorBlocked: boolean;
  minorNotice: string;
  error: string;
}

export interface WalletHistoryData {
  filter: string;
  entries: WalletLedgerItem[];
  purchases: WalletPurchaseItem[];
  nextCursor: string;
  hasMore: boolean;
  totalLoaded: number;
  error: string;
}

export interface WalletPayoutsData {
  summary: WalletEarningsSummaryData;
  account: WalletPayoutAccountInfo;
  requests: WalletPayoutRequestItem[];
  nextCursor: string;
  hasMore: boolean;
  minorBlocked: boolean;
  minorNotice: string;
  error: string;
}

export interface WalletChannelItem {
  id: string;
  handle: string;
  name: string;
  subscriberCount: number;
}

export interface WalletGiftTierItem {
  level: number;
  minCoins: number;
  color: string;
  backgroundColor: string;
  textColor: string;
  maxMessageLength: number;
  highlightSeconds: number;
}

export interface WalletGiftItem {
  id: string;
  direction: string;
  streamId: string;
  streamTitle: string;
  channelId: string;
  channelHandle: string;
  channelName: string;
  senderId: string;
  senderHandle: string;
  senderName: string;
  coins: number;
  netCoins: number;
  tier: number;
  message: string;
  createdAtMs: number;
  createdAtLabel: string;
}

export interface WalletGiftsData {
  tab: string;
  selectedChannelId: string;
  channels: WalletChannelItem[];
  sentGifts: WalletGiftItem[];
  receivedGifts: WalletGiftItem[];
  sentNextCursor: string;
  sentHasMore: boolean;
  receivedNextCursor: string;
  receivedHasMore: boolean;
  receivedTotalCoins: number;
  receivedTotalNetCoins: number;
  receivedGiftCount: number;
  earningsGiftNet: number;
  earningsGiftCount: number;
  platformFeePercent: number;
  minGiftCoins: number;
  maxGiftCoins: number;
  tiers: WalletGiftTierItem[];
  balanceCoins: number;
  bonusClaimable: boolean;
  bonusNextCoins: number;
  minorBlocked: boolean;
  minorNotice: string;
  error: string;
}

export interface WalletActionReply {
  ok: boolean;
  message: string;
  error: string;
  balanceCoins: number;
  balanceEarnings: number;
}

export interface WalletPurchaseReply {
  ok: boolean;
  purchaseId: string;
  status: string;
  statusLabel: string;
  checkoutUrl: string;
  coinsAdded: number;
  balanceCoins: number;
  message: string;
  error: string;
}

export interface WalletPassReply {
  ok: boolean;
  active: boolean;
  planId: string;
  planName: string;
  status: string;
  statusLabel: string;
  autoRenew: boolean;
  message: string;
  error: string;
}

export interface WalletPayoutReply {
  ok: boolean;
  payoutId: string;
  status: string;
  statusLabel: string;
  coins: number;
  payoutLabel: string;
  balanceEarnings: number;
  message: string;
  error: string;
}

export interface WalletGiftReply {
  ok: boolean;
  giftId: string;
  coins: number;
  balanceCoins: number;
  message: string;
  error: string;
}

interface StoredPassState {
  active: boolean;
  planId: string;
  status: "none" | "active" | "cancelled" | "expired";
  autoRenew: boolean;
  renewsAtMs: number;
}

interface StoredPayoutAccount {
  method: number;
  destination: string;
  note: string;
  updatedAtMs: number;
}

export interface WalletRuntimeSnapshot {
  ownerKey: string;
  minor: boolean;
  ceilingYen: number;
  passActive: boolean;
  passPlanId: string;
  payoutConfigured: boolean;
  idempotencySeq: number;
}

let cachedOwnerKey = "";
let cachedMinor = false;
let cachedCeilingYen = 0;
let cachedPassState: StoredPassState | null = null;
let cachedPayoutAccount: WalletPayoutAccountInfo | null = null;
let idempotencySeq = 0;

function resetWalletRuntime(): void {
  cachedOwnerKey = "";
  cachedMinor = false;
  cachedCeilingYen = 0;
  cachedPassState = null;
  cachedPayoutAccount = null;
  idempotencySeq = 0;
}

registerForget("wallet", resetWalletRuntime);

registerForgetUser("wallet", (serverUrl, accountId) => {
  const prefix = `${serverUrl}::${accountId}`;
  if (cachedOwnerKey.startsWith(`${prefix}:`)) {
    resetWalletRuntime();
  }
});

/** Exposes in-memory runtime state for unit tests verifying `runForget()` cleanup. */
export function getWalletRuntimeSnapshotForTests(): WalletRuntimeSnapshot {
  return {
    ownerKey: cachedOwnerKey,
    minor: cachedMinor,
    ceilingYen: cachedCeilingYen,
    passActive: cachedPassState?.active ?? false,
    passPlanId: cachedPassState?.planId ?? "",
    payoutConfigured: cachedPayoutAccount?.configured ?? false,
    idempotencySeq,
  };
}

function ownerKey(ctx: AuthContext): string {
  return `${ctx.serverUrl}::${ctx.accountId}:${ctx.authGen}`;
}

function userStoreSuffix(ctx: AuthContext): string {
  return `${ctx.serverUrl}::${ctx.accountId}`;
}

function ensureContextCache(ctx: AuthContext): void {
  const key = ownerKey(ctx);
  if (key !== cachedOwnerKey) {
    cachedOwnerKey = key;
    cachedMinor = false;
    cachedCeilingYen = 0;
    cachedPassState = null;
    cachedPayoutAccount = null;
  }
}

const WALLET_ERROR_MESSAGES_JA: Record<string, string> = {
  PACKAGE_NOT_FOUND: "指定されたコインパックが見つかりませんでした。",
  PURCHASES_UNAVAILABLE: "現在このサーバーではコインを購入できません。",
  PROVIDER_UNKNOWN: "指定されたお支払い方法は利用できません。",
  IDEMPOTENCY_KEY_INVALID: "送信キーが正しくありません。画面を開き直してお試しください。",
  IDEMPOTENCY_KEY_REUSED: "同じリクエストが重複しました。最新の状態を確認してください。",
  PAYMENT_PROVIDER_ERROR: "決済サービスとの通信でエラーが発生しました。",
  SPENDING_LIMIT_REACHED: "今月の利用上限に達しているため購入・送信できません。",
  SPENDING_LIMIT_INVALID: "利用上限は 0 〜 100,000,000 円の範囲で入力してください。",
  SPENDING_LIMIT_RESTRICTED:
    "18歳未満のアカウントでは利用上限を解除したり上限額を超えたりできません。",
  PURCHASE_NOT_FOUND: "この購入記録は見つかりませんでした。",
  PURCHASE_NOT_PENDING: "この購入はすでに処理が完了または終了しています。",
  DAILY_BONUS_ALREADY_CLAIMED: "本日のログインボーナスはすでに受け取り済みです。",
  DAILY_BONUS_DISABLED: "現在ログインボーナスは利用できません。",
  INVALID_CURSOR: "一覧の読み込み位置が無効です。更新してお試しください。",
  PERIOD_INVALID: "集計期間の指定が正しくありません。",
  PERIOD_TOO_LONG: "集計期間が長すぎます。",
  AMOUNT_INVALID: "コイン数が正しくありません。",
  PAYOUT_BELOW_MINIMUM: "最低出金コイン数に達していません。",
  INSUFFICIENT_EARNINGS: "出金可能な収益コインが不足しています。",
  PAYOUT_ALREADY_OPEN: "審査中または承認済みの出金申請がすでにあります。",
  PAYOUT_METHOD_INVALID: "受け取り方法を選択してください。",
  PAYOUT_DESTINATION_INVALID: "受け取り先の情報を1〜500文字で入力してください。",
  PAYOUT_NOTE_TOO_LONG: "運営へのメッセージは500文字以内で入力してください。",
  PAYOUT_NOT_FOUND: "指定された出金申請が見つかりませんでした。",
  PAYOUT_NOT_PENDING: "審査待ちの申請のみ取り消すことができます。",
  INSUFFICIENT_COINS: "コイン残高が不足しています。",
  STREAM_NOT_FOUND: "対象のライブ配信が見つかりませんでした。",
  STREAM_NOT_LIVE: "この配信は現在ライブ中ではありません。",
  GIFTS_DISABLED: "この配信ではギフトが有効になっていません。",
  GIFT_OWN_STREAM: "自分の配信にはギフトを贈れません。",
  GIFT_AMOUNT_INVALID: "ギフトのコイン数が範囲外です。",
  GIFT_MESSAGE_TOO_LONG: "ギフトメッセージが長すぎます。",
  GIFT_MESSAGE_INVALID: "ギフトメッセージの内容を確認してください。",
  GIFT_RETURNED: "配信が削除されたためコインは返却されました。",
  CHANNEL_NOT_FOUND: "チャンネルが見つかりませんでした。",
};

function toWalletErrorMessage(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = WALLET_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function isOptionalNotFound(error: unknown): boolean {
  return (
    error instanceof RpcError &&
    (error.code === "not_found" || error.code === "unimplemented" || error.status === 404)
  );
}

function formatGroupedInt(value: number): string {
  const n = Math.trunc(Number.isFinite(value) ? value : 0);
  const negative = n < 0;
  const digits = String(negative ? -n : n);
  let out = "";
  let count = 0;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    if (count > 0 && count % 3 === 0) {
      out = `,${out}`;
    }
    out = `${digits[i]}${out}`;
    count += 1;
  }
  return negative ? `-${out}` : out;
}

function formatCoinsLabel(coins: number): string {
  return `${formatGroupedInt(coins)} コイン`;
}

function formatMoneyLabel(minor: number, rawCurrency: string): string {
  const currency = (rawCurrency || "JPY").trim().toUpperCase();
  const safeMinor = Math.trunc(Number.isFinite(minor) ? minor : 0);
  if (currency === "JPY" || currency === "KRW" || currency === "VND") {
    const symbol = currency === "JPY" ? "¥" : `${currency} `;
    return `${symbol}${formatGroupedInt(safeMinor)}`;
  }
  const major = Math.floor(Math.abs(safeMinor) / 100);
  const frac = Math.abs(safeMinor) % 100;
  const fracText = frac < 10 ? `0${frac}` : String(frac);
  const sign = safeMinor < 0 ? "-" : "";
  const symbol = currency === "USD" ? "$" : currency === "EUR" ? "€" : `${currency} `;
  return `${sign}${symbol}${formatGroupedInt(major)}.${fracText}`;
}

function makeIdempotencyKey(prefix: string, accountId: string, nowMs: number): string {
  idempotencySeq += 1;
  const cleanAcc = (accountId || "user").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 16) || "user";
  const ts = Math.max(0, Math.trunc(Number.isFinite(nowMs) ? nowMs : 0));
  const raw = `w-${prefix}-${cleanAcc}-${ts}-${idempotencySeq}`;
  return raw.slice(0, 64);
}

function emptyBalance(): WalletBalanceInfo {
  return {
    coins: 0,
    coinsLabel: "0 コイン",
    earnings: 0,
    earningsLabel: "0 コイン",
    revision: 0,
  };
}

function mapBalance(b?: Balance | null): WalletBalanceInfo {
  const coins = safeInt(b?.coins);
  const earnings = safeInt(b?.earnings);
  return {
    coins,
    coinsLabel: formatCoinsLabel(coins),
    earnings,
    earningsLabel: formatCoinsLabel(earnings),
    revision: safeInt(b?.revision),
  };
}

function emptyDailyBonus(): WalletDailyBonusInfo {
  return {
    available: false,
    claimable: false,
    streak: 0,
    nextCoins: 0,
    nextCycleDay: 0,
    nextClaimAtMs: 0,
    nextClaimAtLabel: "",
    cycle: [],
    longestStreak: 0,
    totalClaims: 0,
  };
}

function mapDailyBonus(b?: DailyBonus | null): WalletDailyBonusInfo {
  if (!b) return emptyDailyBonus();
  const cycle = Array.isArray(b.cycle) ? b.cycle.map((v) => safeInt(v)) : [];
  const nextClaimAtMs = timestampToEpochMs(b.nextClaimAt);
  return {
    available: cycle.length > 0,
    claimable: Boolean(b.claimable),
    streak: safeInt(b.streak),
    nextCoins: safeInt(b.nextCoins),
    nextCycleDay: safeInt(b.nextCycleDay),
    nextClaimAtMs,
    nextClaimAtLabel: formatRelativeDate(nextClaimAtMs),
    cycle,
    longestStreak: safeInt(b.longestStreak),
    totalClaims: safeInt(b.totalClaims),
  };
}

function emptySpendingLimit(): WalletSpendingLimitInfo {
  return {
    hasCeiling: false,
    ceilingYen: 0,
    hasOwnLimit: false,
    ownLimitYen: 0,
    hasLimit: false,
    limitYen: 0,
    spentYen: 0,
    remainingYen: 0,
    usagePercent: 0,
    resetsAtMs: 0,
    resetsAtLabel: "",
    summaryLabel: "今月の利用上限: 設定なし",
  };
}

function mapSpendingLimit(lim?: SpendingLimit | null): WalletSpendingLimitInfo {
  if (!lim) return emptySpendingLimit();
  const hasCeiling = lim.ceilingYen !== undefined;
  const ceilingYen = safeInt(lim.ceilingYen);
  const hasOwnLimit = lim.ownLimitYen !== undefined;
  const ownLimitYen = safeInt(lim.ownLimitYen);
  const hasLimit = lim.limitYen !== undefined;
  const limitYen = safeInt(lim.limitYen);
  const spentYen = safeInt(lim.spentYen);
  const remainingYen =
    lim.remainingYen !== undefined
      ? Math.max(0, safeInt(lim.remainingYen))
      : hasLimit
        ? Math.max(0, limitYen - spentYen)
        : 0;
  const usagePercent =
    hasLimit && limitYen > 0 ? Math.min(100, Math.round((spentYen / limitYen) * 100)) : 0;
  const resetsAtMs = timestampToEpochMs(lim.resetsAt);
  const resetsAtLabel = formatRelativeDate(resetsAtMs);

  let summaryLabel = "今月の利用上限: 上限なし";
  if (hasLimit) {
    summaryLabel = `今月 ${formatMoneyLabel(spentYen, "JPY")} / 上限 ${formatMoneyLabel(limitYen, "JPY")}（残り ${formatMoneyLabel(remainingYen, "JPY")}）`;
  } else if (spentYen > 0) {
    summaryLabel = `今月の利用額: ${formatMoneyLabel(spentYen, "JPY")}（上限なし）`;
  }

  return {
    hasCeiling,
    ceilingYen,
    hasOwnLimit,
    ownLimitYen,
    hasLimit,
    limitYen,
    spentYen,
    remainingYen,
    usagePercent,
    resetsAtMs,
    resetsAtLabel,
    summaryLabel,
  };
}

function badgeCode(badge: PackageBadge): { code: string; label: string } {
  switch (badge) {
    case PackageBadge.POPULAR:
      return { code: "popular", label: "人気" };
    case PackageBadge.BEST_VALUE:
      return { code: "best_value", label: "おトク" };
    case PackageBadge.LIMITED:
      return { code: "limited", label: "期間限定" };
    default:
      return { code: "", label: "" };
  }
}

function packageOverLimit(pkg: CoinPackage, limit: WalletSpendingLimitInfo): boolean {
  if (!limit.hasLimit) return false;
  const currency = (pkg.currency || "JPY").toUpperCase();
  if (currency !== "JPY") return false;
  return safeInt(pkg.priceMinor) > limit.remainingYen;
}

function mapCoinPackage(pkg: CoinPackage, limit: WalletSpendingLimitInfo): WalletCoinPackageItem {
  const coins = safeInt(pkg.coins);
  const bonusCoins = safeInt(pkg.bonusCoins);
  const priceMinor = safeInt(pkg.priceMinor);
  const currency = (pkg.currency || "JPY").toUpperCase();
  const b = badgeCode(pkg.badge);
  const availableUntilMs = timestampToEpochMs(pkg.availableUntil);
  return {
    id: pkg.id ?? "",
    sku: pkg.sku ?? "",
    coins,
    bonusCoins,
    totalCoins: coins + bonusCoins,
    priceMinor,
    currency,
    priceLabel: formatMoneyLabel(priceMinor, currency),
    badge: b.code,
    badgeLabel: b.label,
    sortOrder: safeInt(pkg.sortOrder),
    availableUntilLabel: formatRelativeDate(availableUntilMs),
    overLimit: packageOverLimit(pkg, limit),
  };
}

function purchaseStatusInfo(status: PurchaseStatus): { code: string; label: string } {
  switch (status) {
    case PurchaseStatus.COMPLETED:
      return { code: "completed", label: "完了" };
    case PurchaseStatus.FAILED:
      return { code: "failed", label: "失敗" };
    case PurchaseStatus.CANCELLED:
      return { code: "cancelled", label: "キャンセル" };
    case PurchaseStatus.EXPIRED:
      return { code: "expired", label: "期限切れ" };
    default:
      return { code: "pending", label: "支払い待ち" };
  }
}

function providerLabel(provider: string): string {
  switch ((provider || "").trim().toLowerCase()) {
    case "development":
      return "開発用テスト決済";
    case "stripe":
      return "クレジットカード / Stripe";
    case "apple":
    case "app_store":
      return "App Store";
    case "google":
    case "google_play":
      return "Google Play";
    default:
      return provider || "未設定";
  }
}

function mapPurchase(p: Purchase): WalletPurchaseItem {
  const coins = safeInt(p.coins);
  const bonusCoins = safeInt(p.bonusCoins);
  const priceMinor = safeInt(p.priceMinor);
  const currency = (p.currency || "JPY").toUpperCase();
  const st = purchaseStatusInfo(p.status);
  const createdAtMs = timestampToEpochMs(p.createdAt);
  const completedAtMs = timestampToEpochMs(p.completedAt);
  return {
    id: p.id ?? "",
    status: st.code,
    statusLabel: st.label,
    packageId: p.packageId ?? "",
    sku: p.sku ?? "",
    coins,
    bonusCoins,
    totalCoins: coins + bonusCoins,
    priceMinor,
    currency,
    priceLabel: formatMoneyLabel(priceMinor, currency),
    provider: p.provider ?? "",
    providerLabel: providerLabel(p.provider ?? ""),
    checkoutUrl: p.checkoutUrl ?? "",
    failureReason: p.failureReason ?? "",
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
    completedAtLabel: formatRelativeDate(completedAtMs),
    isPending: p.status === PurchaseStatus.PENDING,
  };
}

function entryKindInfo(entry: LedgerEntry): { code: string; label: string } {
  switch (entry.kind) {
    case EntryKind.GRANT:
      return { code: "grant", label: "付与" };
    case EntryKind.SPEND:
      return { code: "spend", label: "利用" };
    case EntryKind.TRANSFER:
      return safeInt(entry.coinsDelta) < 0
        ? { code: "transfer", label: "送付" }
        : { code: "transfer", label: "受取" };
    case EntryKind.REFUND:
      return { code: "refund", label: "返金" };
    case EntryKind.PAYOUT:
      return { code: "payout", label: "出金" };
    case EntryKind.ADJUSTMENT:
      return { code: "adjustment", label: "調整" };
    default:
      return { code: "other", label: "その他" };
  }
}

function summarizeMemoJson(memoJson: string): string {
  const raw = (memoJson || "").trim();
  if (!raw || raw === "{}") return "";
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== "object") return "";
    const parts: string[] = [];
    if (typeof parsed.pack_name === "string" && parsed.pack_name) {
      parts.push(`パック: ${parsed.pack_name}`);
    }
    if (typeof parsed.sku === "string" && parsed.sku) {
      parts.push(`SKU: ${parsed.sku}`);
    }
    if (typeof parsed.streak === "number" && parsed.streak > 0) {
      parts.push(`${parsed.streak}日連続`);
    }
    if (typeof parsed.channel_id === "string" && parsed.channel_id) {
      parts.push("ライブ配信ギフト");
    }
    return parts.join(" ・ ");
  } catch {
    return "";
  }
}

function mapLedgerEntry(entry: LedgerEntry): WalletLedgerItem {
  const coinsDelta = safeInt(entry.coinsDelta);
  const earningsDelta = safeInt(entry.earningsDelta);
  const isEarnings = earningsDelta !== 0;
  const primaryDelta = isEarnings ? earningsDelta : coinsDelta;
  const isPositive = primaryDelta > 0;
  const sign = primaryDelta > 0 ? "+" : primaryDelta < 0 ? "-" : "";
  const absDelta = primaryDelta < 0 ? -primaryDelta : primaryDelta;
  const k = entryKindInfo(entry);
  const createdAtMs = timestampToEpochMs(entry.createdAt);

  return {
    id: entry.id ?? "",
    kind: k.code,
    kindLabel: k.label,
    reason: entry.reason ?? "",
    description: (entry.description ?? "") || k.label,
    coinsDelta,
    earningsDelta,
    deltaLabel: `${sign}${formatGroupedInt(absDelta)} コイン`,
    isPositive,
    isEarnings,
    amount: safeInt(entry.amount),
    fee: safeInt(entry.fee),
    counterpartHandle: entry.counterpartHidden ? "" : (entry.counterpart?.handle ?? ""),
    counterpartName: entry.counterpartHidden
      ? "ライブ配信チャンネル"
      : entry.counterpart?.displayName || entry.counterpart?.handle || "",
    counterpartHidden: Boolean(entry.counterpartHidden),
    refunded: Boolean(entry.refunded),
    refundOfEntryId: entry.refundOfEntryId ?? "",
    memoSummary: summarizeMemoJson(entry.memoJson ?? ""),
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
  };
}

function filterLedgerItems(entries: LedgerEntry[], filter: string): WalletLedgerItem[] {
  const mapped = entries.map(mapLedgerEntry);
  switch (filter) {
    case "earn":
      return mapped.filter(
        (item) => item.earningsDelta !== 0 || item.coinsDelta > 0 || item.kind === "grant",
      );
    case "spend":
      return mapped.filter((item) => item.coinsDelta < 0 || item.kind === "spend");
    case "gift":
      return mapped.filter(
        (item) =>
          item.reason.toLowerCase().includes("gift") ||
          item.kind === "transfer" ||
          item.memoSummary.includes("ギフト"),
      );
    default:
      return mapped;
  }
}

function payoutMethodInfo(method: PayoutMethod | number): { key: string; label: string } {
  switch (method) {
    case PayoutMethod.BANK_TRANSFER:
      return { key: "bank", label: "銀行振込" };
    case PayoutMethod.PAYPAL:
      return { key: "paypal", label: "PayPal" };
    case PayoutMethod.GIFT_CARD:
      return { key: "gift_card", label: "ギフトカード" };
    case PayoutMethod.OTHER:
      return { key: "other", label: "その他" };
    default:
      return { key: "unknown", label: "未指定" };
  }
}

function payoutStatusInfo(status: PayoutStatus): { code: string; label: string } {
  switch (status) {
    case PayoutStatus.PENDING:
      return { code: "pending", label: "審査待ち" };
    case PayoutStatus.APPROVED:
      return { code: "approved", label: "承認済み" };
    case PayoutStatus.REJECTED:
      return { code: "rejected", label: "却下" };
    case PayoutStatus.PAID:
      return { code: "paid", label: "支払い済み" };
    case PayoutStatus.CANCELLED:
      return { code: "cancelled", label: "取り消し" };
    default:
      return { code: "unknown", label: "不明" };
  }
}

function mapPayoutRequest(p: PayoutRequest): WalletPayoutRequestItem {
  const st = payoutStatusInfo(p.status);
  const m = payoutMethodInfo(p.method);
  const payoutMinor = safeInt(p.payoutMinor);
  const currency = (p.currency || "JPY").toUpperCase();
  const createdAtMs = timestampToEpochMs(p.createdAt);
  const reviewedAtMs = timestampToEpochMs(p.reviewedAt);
  const paidAtMs = timestampToEpochMs(p.paidAt);
  return {
    id: p.id ?? "",
    status: st.code,
    statusLabel: st.label,
    coins: safeInt(p.coins),
    payoutMinor,
    currency,
    payoutLabel: formatMoneyLabel(payoutMinor, currency),
    method: safeInt(p.method),
    methodKey: m.key,
    methodLabel: m.label,
    destination: p.destination ?? "",
    note: p.note ?? "",
    reviewNote: p.reviewNote ?? "",
    paymentReference: p.paymentReference ?? "",
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
    reviewedAtLabel: formatRelativeDate(reviewedAtMs),
    paidAtLabel: formatRelativeDate(paidAtMs),
    canCancel: p.status === PayoutStatus.PENDING,
  };
}

function mapPayoutTerms(terms?: PayoutTerms | null): WalletPayoutTermsInfo {
  const minCoins = safeInt(terms?.minCoins) || 1000;
  const currency = (terms?.currency || "JPY").toUpperCase();
  const minorPer100Coins = safeInt(terms?.minorPer100Coins) || 100;
  const platformFeePercent = safeInt(terms?.platformFeePercent);
  const rateLabel = formatMoneyLabel(minorPer100Coins, currency);
  const termsLabel = `${formatGroupedInt(minCoins)}コインから出金可能 ・ 100コイン＝${rateLabel} ・ 手数料 ${platformFeePercent}%`;
  return {
    minCoins,
    currency,
    minorPer100Coins,
    rateLabel,
    platformFeePercent,
    termsLabel,
  };
}

interface PassTemplate {
  id: string;
  name: string;
  badge: string;
  priceMinor: number;
  currency: string;
  billingCycleLabel: string;
  monthlyBonusCoins: number;
  summary: string;
  perks: string[];
}

const TOKULY_PASS_TEMPLATES: PassTemplate[] = [
  {
    id: "pass_monthly",
    name: "Tokuly Pass 月額プラン",
    badge: "人気",
    priceMinor: 580,
    currency: "JPY",
    billingCycleLabel: "月額自動更新",
    monthlyBonusCoins: 300,
    summary: "毎月ボーナスコインと限定特典が受け取れるスタンダードパス",
    perks: [
      "毎月 300 ボーナスコイン付与",
      "限定スタンプ・カスタム絵文字のアンロック",
      "プロフィールに Tokuly Pass バッジを表示",
      "ライブチャット・質問箱のハイライト特典",
    ],
  },
  {
    id: "pass_yearly",
    name: "Tokuly Pass 年額プラン",
    badge: "おトク",
    priceMinor: 5800,
    currency: "JPY",
    billingCycleLabel: "年額自動更新（2か月分おトク）",
    monthlyBonusCoins: 400,
    summary: "年払いで2か月分お得に使えるクリエイター応援プラン",
    perks: [
      "毎月 400 ボーナスコイン付与",
      "限定スタンプ・カスタム絵文字のアンロック",
      "プロフィールにゴールド Pass バッジを表示",
      "優先サポート＆年間契約割引（2か月分無料）",
    ],
  },
];

function findPassTemplate(planId: string): PassTemplate | undefined {
  return TOKULY_PASS_TEMPLATES.find((p) => p.id === planId);
}

function readStoredPassState(store: Store, ctx: AuthContext): StoredPassState {
  if (cachedPassState && cachedOwnerKey === ownerKey(ctx)) {
    return cachedPassState;
  }
  const raw = store.get(`${PASS_STORE_PREFIX}${userStoreSuffix(ctx)}`);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<StoredPassState> | null;
      if (parsed && typeof parsed === "object") {
        const state: StoredPassState = {
          active: Boolean(parsed.active),
          planId: typeof parsed.planId === "string" ? parsed.planId : "",
          status:
            parsed.status === "active" ||
            parsed.status === "cancelled" ||
            parsed.status === "expired"
              ? parsed.status
              : "none",
          autoRenew: Boolean(parsed.autoRenew),
          renewsAtMs: typeof parsed.renewsAtMs === "number" ? parsed.renewsAtMs : 0,
        };
        cachedPassState = state;
        return state;
      }
    } catch {
      // Ignore malformed persisted pass state.
    }
  }
  return { active: false, planId: "", status: "none", autoRenew: false, renewsAtMs: 0 };
}

function writeStoredPassState(store: Store, ctx: AuthContext, state: StoredPassState): void {
  cachedPassState = state;
  store.set(`${PASS_STORE_PREFIX}${userStoreSuffix(ctx)}`, JSON.stringify(state));
}

function readStoredPayoutAccount(store: Store, ctx: AuthContext): StoredPayoutAccount | null {
  const raw = store.get(`${PAYOUT_ACCOUNT_STORE_PREFIX}${userStoreSuffix(ctx)}`);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredPayoutAccount> | null;
    if (!parsed || typeof parsed !== "object" || typeof parsed.destination !== "string") {
      return null;
    }
    return {
      method: typeof parsed.method === "number" ? parsed.method : PayoutMethod.BANK_TRANSFER,
      destination: parsed.destination,
      note: typeof parsed.note === "string" ? parsed.note : "",
      updatedAtMs: typeof parsed.updatedAtMs === "number" ? parsed.updatedAtMs : 0,
    };
  } catch {
    return null;
  }
}

function writeStoredPayoutAccount(
  store: Store,
  ctx: AuthContext,
  account: StoredPayoutAccount,
): WalletPayoutAccountInfo {
  store.set(`${PAYOUT_ACCOUNT_STORE_PREFIX}${userStoreSuffix(ctx)}`, JSON.stringify(account));
  const m = payoutMethodInfo(account.method);
  const info: WalletPayoutAccountInfo = {
    configured: Boolean(account.destination.trim()),
    method: account.method,
    methodKey: m.key,
    methodLabel: m.label,
    destination: account.destination,
    note: account.note,
    updatedAtLabel: formatRelativeDate(account.updatedAtMs),
  };
  cachedPayoutAccount = info;
  return info;
}

function buildPassPlans(
  activePlanId: string,
  active: boolean,
  serverPackages: CoinPackage[],
): WalletPassPlanItem[] {
  return TOKULY_PASS_TEMPLATES.map((tpl) => {
    const matchingPkg = serverPackages.find(
      (pkg) => pkg.sku === tpl.id || pkg.id === tpl.id || pkg.sku.includes(tpl.id),
    );
    const priceMinor = matchingPkg ? safeInt(matchingPkg.priceMinor) : tpl.priceMinor;
    const currency = matchingPkg
      ? (matchingPkg.currency || tpl.currency).toUpperCase()
      : tpl.currency;
    return {
      id: tpl.id,
      name: tpl.name,
      badge: tpl.badge,
      priceLabel: `${formatMoneyLabel(priceMinor, currency)} / ${tpl.id === "pass_yearly" ? "年" : "月"}`,
      priceMinor,
      currency,
      billingCycleLabel: tpl.billingCycleLabel,
      monthlyBonusCoins: tpl.monthlyBonusCoins,
      summary: tpl.summary,
      perks: [...tpl.perks],
      isCurrent: active && activePlanId === tpl.id,
      serverPackageId: matchingPkg?.id ?? "",
    };
  });
}

function resolvePassEffectiveState(
  store: Store,
  ctx: AuthContext,
  features: Record<string, boolean>,
  purchases: Purchase[],
): StoredPassState {
  const stored = readStoredPassState(store, ctx);
  if (stored.active) return stored;

  if (features.tokuly_pass_yearly) {
    return {
      active: true,
      planId: "pass_yearly",
      status: "active",
      autoRenew: true,
      renewsAtMs: 0,
    };
  }
  if (features.tokuly_pass || features.pass || features.premium) {
    return {
      active: true,
      planId: "pass_monthly",
      status: "active",
      autoRenew: true,
      renewsAtMs: 0,
    };
  }
  const passPurchase = purchases.find(
    (p) =>
      p.status === PurchaseStatus.COMPLETED &&
      (p.sku.toLowerCase().includes("pass") || p.packageId.toLowerCase().includes("pass")),
  );
  if (passPurchase) {
    const planId = passPurchase.sku.includes("yearly") ? "pass_yearly" : "pass_monthly";
    return {
      active: true,
      planId,
      status: "active",
      autoRenew: true,
      renewsAtMs: timestampToEpochMs(passPurchase.completedAt),
    };
  }
  return stored;
}

function passStatusLabel(state: StoredPassState): string {
  switch (state.status) {
    case "active":
      return state.autoRenew ? "有効（自動更新オン）" : "有効（更新停止中）";
    case "cancelled":
      return "解約予約済み";
    case "expired":
      return "期限切れ";
    default:
      return "未加入";
  }
}

function buildMinorNotice(isMinor: boolean, ceilingYen: number): string {
  if (!isMinor) return "";
  if (ceilingYen > 0) {
    return `18歳未満の保護設定により、コイン購入・有料Tokuly Pass・収益出金・ギフト送信は制限されています（月間利用上限: ${formatMoneyLabel(ceilingYen, "JPY")}まで）。`;
  }
  return "18歳未満の保護設定により、コイン購入・有料Tokuly Pass・収益出金・ギフト送信は制限されています。";
}

function emptyHomeData(isMinor: boolean, error: string): WalletHomeData {
  return {
    balance: emptyBalance(),
    bonus: emptyDailyBonus(),
    limit: emptySpendingLimit(),
    passActive: false,
    passPlanName: "未加入",
    passStatusLabel: "未加入",
    earningsAvailable: 0,
    earningsPendingPayout: 0,
    earningsLifetimeEarned: 0,
    minPayoutCoins: 1000,
    featuredPackages: [],
    recentEntries: [],
    minorBlocked: isMinor,
    minorNotice: buildMinorNotice(isMinor, 0),
    error,
  };
}

/** Loads wallet home overview: balance, daily bonus, spending limit, pass status, earnings, recent ledger. */
export async function walletLoadHome(
  args: [number, boolean],
  store: Store,
): Promise<WalletHomeData> {
  const [authGen, argMinor] = args;
  if (authGen <= 0) return emptyHomeData(Boolean(argMinor), "");

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyHomeData(Boolean(argMinor), "ログインが必要です。");
  ensureContextCache(ctx);

  const [balRes, bonusRes, limitRes, pkgRes, ledgerRes, purchasesRes, earningsRes, meRes] =
    await Promise.allSettled([
      callAuthedUnary(store, WalletService.method.getBalance, {}),
      callAuthedUnary(store, WalletService.method.getDailyBonus, {}),
      callAuthedUnary(store, WalletService.method.getSpendingLimit, {}),
      callAuthedUnary(store, WalletService.method.listCoinPackages, {}),
      callAuthedUnary(store, WalletService.method.listLedgerEntries, {
        account: LedgerAccount.UNSPECIFIED,
        page: { limit: 6, cursor: "" },
      }),
      callAuthedUnary(store, WalletService.method.listPurchases, {
        page: { limit: 10, cursor: "" },
      }),
      callAuthedUnary(store, EarningsService.method.getEarningsSummary, {
        bucket: EarningsBucket.DAY,
      }),
      callAuthedUnary(store, AccountService.method.getMe, {}),
    ]);

  for (const res of [
    balRes,
    bonusRes,
    limitRes,
    pkgRes,
    ledgerRes,
    purchasesRes,
    earningsRes,
    meRes,
  ]) {
    if (res.status === "rejected" && isBakeError(res.reason)) {
      throw res.reason;
    }
  }

  const me = meRes.status === "fulfilled" ? meRes.value.me : undefined;
  const minor = Boolean(argMinor) || Boolean(me?.minor);
  cachedMinor = minor;

  const limit = mapSpendingLimit(
    limitRes.status === "fulfilled" ? limitRes.value.limit : undefined,
  );
  if (limit.hasCeiling) {
    cachedCeilingYen = limit.ceilingYen;
  }

  const balance = mapBalance(balRes.status === "fulfilled" ? balRes.value.balance : undefined);
  const bonus = mapDailyBonus(bonusRes.status === "fulfilled" ? bonusRes.value.bonus : undefined);
  const purchases = purchasesRes.status === "fulfilled" ? purchasesRes.value.purchases : [];
  const rawPackages = pkgRes.status === "fulfilled" ? pkgRes.value.packages : [];
  const featuredPackages = rawPackages
    .filter((pkg) => pkg.active && !pkg.sku.toLowerCase().includes("pass"))
    .slice(0, 4)
    .map((pkg) => mapCoinPackage(pkg, limit));

  const recentEntries = (ledgerRes.status === "fulfilled" ? ledgerRes.value.entries : [])
    .slice(0, 6)
    .map(mapLedgerEntry);

  const earningsSummary = earningsRes.status === "fulfilled" ? earningsRes.value : undefined;
  const terms = mapPayoutTerms(earningsSummary?.payoutTerms);
  const passState = resolvePassEffectiveState(store, ctx, me?.features ?? {}, purchases);
  const activePlan = findPassTemplate(passState.planId);

  let loadError = "";
  if (balRes.status === "rejected" && !isOptionalNotFound(balRes.reason)) {
    loadError = toWalletErrorMessage(balRes.reason);
  }

  return {
    balance,
    bonus,
    limit,
    passActive: passState.active,
    passPlanName: passState.active ? (activePlan?.name ?? "Tokuly Pass") : "未加入",
    passStatusLabel: passStatusLabel(passState),
    earningsAvailable: safeInt(earningsSummary?.available) || balance.earnings,
    earningsPendingPayout: safeInt(earningsSummary?.pendingPayout),
    earningsLifetimeEarned: safeInt(earningsSummary?.lifetimeEarned),
    minPayoutCoins: terms.minCoins,
    featuredPackages,
    recentEntries,
    minorBlocked: minor,
    minorNotice: buildMinorNotice(minor, limit.ceilingYen),
    error: loadError,
  };
}

function emptyPassData(isMinor: boolean, error: string): WalletPassStatusData {
  return {
    active: false,
    planId: "",
    planName: "未加入",
    status: "none",
    statusLabel: "未加入",
    autoRenew: false,
    renewsAtMs: 0,
    renewsAtLabel: "",
    perks: [...TOKULY_PASS_TEMPLATES[0]!.perks],
    plans: buildPassPlans("", false, []),
    balance: emptyBalance(),
    limit: emptySpendingLimit(),
    packages: [],
    providers: [],
    recentPurchases: [],
    minorBlocked: isMinor,
    minorNotice: buildMinorNotice(isMinor, 0),
    error,
  };
}

/** Loads Tokuly Pass membership status, plans, coin packages, spending limit, and recent purchases. */
export async function walletLoadPass(
  args: [number, boolean],
  store: Store,
): Promise<WalletPassStatusData> {
  const [authGen, argMinor] = args;
  if (authGen <= 0) return emptyPassData(Boolean(argMinor), "");

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyPassData(Boolean(argMinor), "ログインが必要です。");
  ensureContextCache(ctx);

  const [balRes, pkgRes, purchasesRes, limitRes, meRes] = await Promise.allSettled([
    callAuthedUnary(store, WalletService.method.getBalance, {}),
    callAuthedUnary(store, WalletService.method.listCoinPackages, {}),
    callAuthedUnary(store, WalletService.method.listPurchases, {
      page: { limit: 15, cursor: "" },
    }),
    callAuthedUnary(store, WalletService.method.getSpendingLimit, {}),
    callAuthedUnary(store, AccountService.method.getMe, {}),
  ]);

  for (const res of [balRes, pkgRes, purchasesRes, limitRes, meRes]) {
    if (res.status === "rejected" && isBakeError(res.reason)) {
      throw res.reason;
    }
  }

  const me = meRes.status === "fulfilled" ? meRes.value.me : undefined;
  const minor = Boolean(argMinor) || Boolean(me?.minor);
  cachedMinor = minor;

  const limit = mapSpendingLimit(
    limitRes.status === "fulfilled" ? limitRes.value.limit : undefined,
  );
  if (limit.hasCeiling) {
    cachedCeilingYen = limit.ceilingYen;
  }

  const balance = mapBalance(balRes.status === "fulfilled" ? balRes.value.balance : undefined);
  const rawPackages = pkgRes.status === "fulfilled" ? pkgRes.value.packages : [];
  const providers = pkgRes.status === "fulfilled" ? [...pkgRes.value.providers] : [];
  const purchases = purchasesRes.status === "fulfilled" ? purchasesRes.value.purchases : [];

  const passState = resolvePassEffectiveState(store, ctx, me?.features ?? {}, purchases);
  const activePlan = findPassTemplate(passState.planId) ?? TOKULY_PASS_TEMPLATES[0]!;
  const coinShopPackages = rawPackages
    .filter((pkg) => pkg.active && !pkg.sku.toLowerCase().includes("pass"))
    .map((pkg) => mapCoinPackage(pkg, limit));

  let loadError = "";
  if (pkgRes.status === "rejected" && !isOptionalNotFound(pkgRes.reason)) {
    loadError = toWalletErrorMessage(pkgRes.reason);
  } else if (balRes.status === "rejected" && !isOptionalNotFound(balRes.reason)) {
    loadError = toWalletErrorMessage(balRes.reason);
  }

  return {
    active: passState.active,
    planId: passState.planId,
    planName: passState.active ? activePlan.name : "未加入",
    status: passState.status,
    statusLabel: passStatusLabel(passState),
    autoRenew: passState.autoRenew,
    renewsAtMs: passState.renewsAtMs,
    renewsAtLabel: formatRelativeDate(passState.renewsAtMs),
    perks: [...activePlan.perks],
    plans: buildPassPlans(passState.planId, passState.active, rawPackages),
    balance,
    limit,
    packages: coinShopPackages,
    providers,
    recentPurchases: purchases.slice(0, 10).map(mapPurchase),
    minorBlocked: minor,
    minorNotice: buildMinorNotice(minor, limit.ceilingYen),
    error: loadError,
  };
}

function emptyHistoryData(filter: string, error: string): WalletHistoryData {
  return {
    filter,
    entries: [],
    purchases: [],
    nextCursor: "",
    hasMore: false,
    totalLoaded: 0,
    error,
  };
}

/** Loads filtered ledger history (`all` / `earn` / `spend` / `gift`) and recent purchases with cursor pagination. */
export async function walletLoadHistory(
  args: [number, string, string, number],
  store: Store,
): Promise<WalletHistoryData> {
  const [authGen, rawFilter, rawCursor, rawLimit] = args;
  const filter =
    rawFilter === "earn" || rawFilter === "spend" || rawFilter === "gift" ? rawFilter : "all";
  const cursor = typeof rawCursor === "string" ? rawCursor.trim() : "";
  const limit =
    typeof rawLimit === "number" && Number.isFinite(rawLimit) && rawLimit > 0
      ? Math.min(100, Math.floor(rawLimit))
      : DEFAULT_PAGE_SIZE;

  if (authGen <= 0) return emptyHistoryData(filter, "");

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyHistoryData(filter, "ログインが必要です。");
  ensureContextCache(ctx);

  const account =
    filter === "earn"
      ? LedgerAccount.EARNINGS
      : filter === "spend"
        ? LedgerAccount.COINS
        : LedgerAccount.UNSPECIFIED;

  const [ledgerRes, purchasesRes] = await Promise.allSettled([
    callAuthedUnary(store, WalletService.method.listLedgerEntries, {
      account,
      page: { limit, cursor },
    }),
    callAuthedUnary(store, WalletService.method.listPurchases, {
      page: { limit: 10, cursor: "" },
    }),
  ]);

  if (ledgerRes.status === "rejected" && isBakeError(ledgerRes.reason)) {
    throw ledgerRes.reason;
  }
  if (purchasesRes.status === "rejected" && isBakeError(purchasesRes.reason)) {
    throw purchasesRes.reason;
  }

  if (ledgerRes.status === "rejected") {
    return emptyHistoryData(filter, toWalletErrorMessage(ledgerRes.reason));
  }

  const items = filterLedgerItems(ledgerRes.value.entries, filter);
  const purchases =
    purchasesRes.status === "fulfilled" ? purchasesRes.value.purchases.map(mapPurchase) : [];

  return {
    filter,
    entries: items,
    purchases,
    nextCursor: ledgerRes.value.page?.nextCursor ?? "",
    hasMore: Boolean(ledgerRes.value.page?.hasMore),
    totalLoaded: items.length,
    error: "",
  };
}

function emptyPayoutsData(isMinor: boolean, range: string, error: string): WalletPayoutsData {
  return {
    summary: {
      available: 0,
      pendingPayout: 0,
      lifetimeEarned: 0,
      lifetimePaidOut: 0,
      periodGross: 0,
      periodFee: 0,
      periodNet: 0,
      periodCount: 0,
      range,
      terms: mapPayoutTerms(undefined),
      byReason: [],
      series: [],
      hasOpenRequest: false,
      canRequestPayout: false,
      coinsToMinimum: 1000,
      progressPercent: 0,
    },
    account: {
      configured: false,
      method: PayoutMethod.BANK_TRANSFER,
      methodKey: "bank",
      methodLabel: "銀行振込",
      destination: "",
      note: "",
      updatedAtLabel: "",
    },
    requests: [],
    nextCursor: "",
    hasMore: false,
    minorBlocked: isMinor,
    minorNotice: buildMinorNotice(isMinor, 0),
    error,
  };
}

/** Loads creator earnings summary, payout terms, saved payout account, and payout request history. */
export async function walletLoadPayouts(
  args: [number, boolean, string, string],
  store: Store,
): Promise<WalletPayoutsData> {
  const [authGen, argMinor, rawRange, rawCursor] = args;
  const range = rawRange === "7d" || rawRange === "12m" ? rawRange : "30d";
  const cursor = typeof rawCursor === "string" ? rawCursor.trim() : "";

  if (authGen <= 0) return emptyPayoutsData(Boolean(argMinor), range, "");

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyPayoutsData(Boolean(argMinor), range, "ログインが必要です。");
  ensureContextCache(ctx);

  const bucket = range === "12m" ? EarningsBucket.MONTH : EarningsBucket.DAY;

  const [summaryRes, listRes, meRes] = await Promise.allSettled([
    callAuthedUnary(store, EarningsService.method.getEarningsSummary, { bucket }),
    callAuthedUnary(store, EarningsService.method.listPayoutRequests, {
      page: { limit: DEFAULT_PAGE_SIZE, cursor },
    }),
    callAuthedUnary(store, AccountService.method.getMe, {}),
  ]);

  for (const res of [summaryRes, listRes, meRes]) {
    if (res.status === "rejected" && isBakeError(res.reason)) {
      throw res.reason;
    }
  }

  const me = meRes.status === "fulfilled" ? meRes.value.me : undefined;
  const minor = Boolean(argMinor) || Boolean(me?.minor);
  cachedMinor = minor;

  if (summaryRes.status === "rejected" && !isOptionalNotFound(summaryRes.reason)) {
    return emptyPayoutsData(minor, range, toWalletErrorMessage(summaryRes.reason));
  }

  const s = summaryRes.status === "fulfilled" ? summaryRes.value : undefined;
  const available = safeInt(s?.available);
  const pendingPayout = safeInt(s?.pendingPayout);
  const lifetimeEarned = safeInt(s?.lifetimeEarned);
  const lifetimePaidOut = safeInt(s?.lifetimePaidOut);
  const terms = mapPayoutTerms(s?.payoutTerms);
  const requests =
    listRes.status === "fulfilled" ? listRes.value.payouts.map(mapPayoutRequest) : [];
  const hasOpenRequest = requests.some((r) => r.status === "pending" || r.status === "approved");
  const coinsToMinimum = Math.max(0, terms.minCoins - available);
  const progressPercent =
    terms.minCoins > 0 ? Math.min(100, Math.round((available / terms.minCoins) * 100)) : 100;

  const rawReasons = s?.byReason ?? [];
  const maxReasonNet = rawReasons.reduce((max, item) => {
    const net = safeInt(item.totals?.net);
    return Math.max(net, max);
  }, 0);
  const byReason: WalletEarningsByReasonItem[] = rawReasons.map((r) => {
    const net = safeInt(r.totals?.net);
    return {
      reason: r.reason ?? "",
      label: (r.label ?? "") || r.reason || "その他",
      gross: safeInt(r.totals?.gross),
      fee: safeInt(r.totals?.fee),
      net,
      count: safeInt(r.totals?.count),
      sharePercent: maxReasonNet > 0 ? Math.round((net / maxReasonNet) * 100) : 0,
    };
  });

  const series: WalletEarningsSeriesItem[] = (s?.series ?? []).map((pt) => {
    const startMs = timestampToEpochMs(pt.periodStart);
    return {
      periodStartMs: startMs,
      periodLabel: formatRelativeDate(startMs),
      gross: safeInt(pt.totals?.gross),
      fee: safeInt(pt.totals?.fee),
      net: safeInt(pt.totals?.net),
      count: safeInt(pt.totals?.count),
    };
  });

  const storedAccount = readStoredPayoutAccount(store, ctx);
  const fallbackRequest = requests[0];
  const account: WalletPayoutAccountInfo = storedAccount
    ? {
        configured: Boolean(storedAccount.destination.trim()),
        method: storedAccount.method,
        methodKey: payoutMethodInfo(storedAccount.method).key,
        methodLabel: payoutMethodInfo(storedAccount.method).label,
        destination: storedAccount.destination,
        note: storedAccount.note,
        updatedAtLabel: formatRelativeDate(storedAccount.updatedAtMs),
      }
    : fallbackRequest
      ? {
          configured: Boolean(fallbackRequest.destination.trim()),
          method: fallbackRequest.method,
          methodKey: fallbackRequest.methodKey,
          methodLabel: fallbackRequest.methodLabel,
          destination: fallbackRequest.destination,
          note: "",
          updatedAtLabel: fallbackRequest.createdAtLabel,
        }
      : {
          configured: false,
          method: PayoutMethod.BANK_TRANSFER,
          methodKey: "bank",
          methodLabel: "銀行振込",
          destination: "",
          note: "",
          updatedAtLabel: "",
        };
  cachedPayoutAccount = account;

  let listError = "";
  if (listRes.status === "rejected" && !isOptionalNotFound(listRes.reason)) {
    listError = toWalletErrorMessage(listRes.reason);
  }

  return {
    summary: {
      available,
      pendingPayout,
      lifetimeEarned,
      lifetimePaidOut,
      periodGross: safeInt(s?.period?.gross),
      periodFee: safeInt(s?.period?.fee),
      periodNet: safeInt(s?.period?.net),
      periodCount: safeInt(s?.period?.count),
      range,
      terms,
      byReason,
      series,
      hasOpenRequest,
      canRequestPayout: !minor && !hasOpenRequest && available >= terms.minCoins,
      coinsToMinimum,
      progressPercent,
    },
    account,
    requests,
    nextCursor: listRes.status === "fulfilled" ? (listRes.value.page?.nextCursor ?? "") : "",
    hasMore: listRes.status === "fulfilled" ? Boolean(listRes.value.page?.hasMore) : false,
    minorBlocked: minor,
    minorNotice: buildMinorNotice(minor, cachedCeilingYen),
    error: listError,
  };
}

function mapGiftTier(tier: GiftTier): WalletGiftTierItem {
  return {
    level: safeInt(tier.level),
    minCoins: safeInt(tier.minCoins),
    color: tier.color ?? "",
    backgroundColor: tier.backgroundColor ?? "",
    textColor: tier.textColor ?? "",
    maxMessageLength: safeInt(tier.maxMessageLength),
    highlightSeconds: safeInt(tier.highlightSeconds),
  };
}

function mapGiftItem(gift: Gift, direction: "sent" | "received"): WalletGiftItem {
  const createdAtMs = timestampToEpochMs(gift.createdAt);
  return {
    id: gift.id ?? "",
    direction,
    streamId: gift.streamId ?? "",
    streamTitle: gift.streamTitle ?? "",
    channelId: gift.channel?.id ?? "",
    channelHandle: gift.channel?.handle ?? "",
    channelName: gift.channel?.name ?? "",
    senderId: gift.sender?.id ?? "",
    senderHandle: gift.sender?.handle ?? "",
    senderName: gift.sender?.displayName || gift.sender?.handle || "削除済みユーザー",
    coins: safeInt(gift.coins),
    netCoins: safeInt(gift.netCoins),
    tier: safeInt(gift.tier),
    message: gift.message ?? "",
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
  };
}

function emptyGiftsData(isMinor: boolean, tab: string, error: string): WalletGiftsData {
  return {
    tab,
    selectedChannelId: "",
    channels: [],
    sentGifts: [],
    receivedGifts: [],
    sentNextCursor: "",
    sentHasMore: false,
    receivedNextCursor: "",
    receivedHasMore: false,
    receivedTotalCoins: 0,
    receivedTotalNetCoins: 0,
    receivedGiftCount: 0,
    earningsGiftNet: 0,
    earningsGiftCount: 0,
    platformFeePercent: 0,
    minGiftCoins: 1,
    maxGiftCoins: 50000,
    tiers: [],
    balanceCoins: 0,
    bonusClaimable: false,
    bonusNextCoins: 0,
    minorBlocked: isMinor,
    minorNotice: buildMinorNotice(isMinor, 0),
    error,
  };
}

/** Loads sent/received gifts, creator gift stats, gift tiers, and claimable login bonus status. */
export async function walletLoadGifts(
  args: [number, boolean, string, string, string],
  store: Store,
): Promise<WalletGiftsData> {
  const [authGen, argMinor, rawTab, rawChannelId, rawCursor] = args;
  const tab = rawTab === "sent" ? "sent" : "received";
  const requestedChannelId = typeof rawChannelId === "string" ? rawChannelId.trim() : "";
  const cursor = typeof rawCursor === "string" ? rawCursor.trim() : "";

  if (authGen <= 0) return emptyGiftsData(Boolean(argMinor), tab, "");

  const ctx = activeAuthContext(store);
  if (!ctx) return emptyGiftsData(Boolean(argMinor), tab, "ログインが必要です。");
  ensureContextCache(ctx);

  const [tiersRes, sentRes, channelsRes, balanceRes, bonusRes, earningsRes, meRes] =
    await Promise.allSettled([
      callAuthedUnary(store, LiveGiftService.method.getGiftTiers, {}),
      callAuthedUnary(store, LiveGiftService.method.listSentGifts, {
        page: { limit: DEFAULT_PAGE_SIZE, cursor: tab === "sent" ? cursor : "" },
      }),
      callAuthedUnary(store, ChannelService.method.listMyChannels, {}),
      callAuthedUnary(store, WalletService.method.getBalance, {}),
      callAuthedUnary(store, WalletService.method.getDailyBonus, {}),
      callAuthedUnary(store, EarningsService.method.getEarningsSummary, {
        bucket: EarningsBucket.DAY,
      }),
      callAuthedUnary(store, AccountService.method.getMe, {}),
    ]);

  for (const res of [tiersRes, sentRes, channelsRes, balanceRes, bonusRes, earningsRes, meRes]) {
    if (res.status === "rejected" && isBakeError(res.reason)) {
      throw res.reason;
    }
  }

  const me = meRes.status === "fulfilled" ? meRes.value.me : undefined;
  const minor = Boolean(argMinor) || Boolean(me?.minor);
  cachedMinor = minor;

  const channels: WalletChannelItem[] =
    channelsRes.status === "fulfilled"
      ? channelsRes.value.channels.map((ch) => ({
          id: ch.summary?.id ?? "",
          handle: ch.summary?.handle ?? "",
          name: ch.summary?.name || ch.summary?.handle || "マイチャンネル",
          subscriberCount: safeInt(ch.summary?.subscriberCount),
        }))
      : [];

  const selectedChannelId =
    requestedChannelId && channels.some((c) => c.id === requestedChannelId)
      ? requestedChannelId
      : (channels[0]?.id ?? "");

  let receivedGifts: WalletGiftItem[] = [];
  let receivedNextCursor = "";
  let receivedHasMore = false;
  let receivedTotalCoins = 0;
  let receivedTotalNetCoins = 0;
  let receivedError = "";

  if (selectedChannelId) {
    try {
      const rec = await callAuthedUnary(store, LiveGiftService.method.listReceivedGifts, {
        channelId: selectedChannelId,
        streamId: "",
        page: { limit: DEFAULT_PAGE_SIZE, cursor: tab === "received" ? cursor : "" },
      });
      receivedGifts = rec.gifts.map((g) => mapGiftItem(g, "received"));
      receivedNextCursor = rec.page?.nextCursor ?? "";
      receivedHasMore = Boolean(rec.page?.hasMore);
      receivedTotalCoins = safeInt(rec.totalCoins);
      receivedTotalNetCoins = safeInt(rec.totalNetCoins);
    } catch (error) {
      if (isBakeError(error)) throw error;
      if (!isOptionalNotFound(error)) {
        receivedError = toWalletErrorMessage(error);
      }
    }
  }

  const sentGifts =
    sentRes.status === "fulfilled" ? sentRes.value.gifts.map((g) => mapGiftItem(g, "sent")) : [];
  const tiersData = tiersRes.status === "fulfilled" ? tiersRes.value : undefined;
  const earningsData = earningsRes.status === "fulfilled" ? earningsRes.value : undefined;
  const giftByReason = (earningsData?.byReason ?? []).find((r) =>
    r.reason.toLowerCase().includes("gift"),
  );
  const bonus = mapDailyBonus(bonusRes.status === "fulfilled" ? bonusRes.value.bonus : undefined);
  const balanceCoins =
    balanceRes.status === "fulfilled" ? safeInt(balanceRes.value.balance?.coins) : 0;

  let loadError = receivedError;
  if (!loadError && sentRes.status === "rejected" && !isOptionalNotFound(sentRes.reason)) {
    loadError = toWalletErrorMessage(sentRes.reason);
  }

  return {
    tab,
    selectedChannelId,
    channels,
    sentGifts,
    receivedGifts,
    sentNextCursor: sentRes.status === "fulfilled" ? (sentRes.value.page?.nextCursor ?? "") : "",
    sentHasMore: sentRes.status === "fulfilled" ? Boolean(sentRes.value.page?.hasMore) : false,
    receivedNextCursor,
    receivedHasMore,
    receivedTotalCoins,
    receivedTotalNetCoins,
    receivedGiftCount: receivedGifts.length,
    earningsGiftNet: safeInt(giftByReason?.totals?.net),
    earningsGiftCount: safeInt(giftByReason?.totals?.count),
    platformFeePercent:
      safeInt(tiersData?.platformFeePercent) ||
      safeInt(earningsData?.payoutTerms?.platformFeePercent),
    minGiftCoins: safeInt(tiersData?.minCoins) || 1,
    maxGiftCoins: safeInt(tiersData?.maxCoins) || 50000,
    tiers: (tiersData?.tiers ?? []).map(mapGiftTier),
    balanceCoins,
    bonusClaimable: bonus.claimable,
    bonusNextCoins: bonus.nextCoins,
    minorBlocked: minor,
    minorNotice: buildMinorNotice(minor, cachedCeilingYen),
    error: loadError,
  };
}

/** Claims the free daily login bonus (available to all users including minors). */
export async function walletClaimDailyBonus(
  _args: unknown[],
  store: Store,
): Promise<WalletActionReply> {
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      message: "",
      error: "ログインが必要です。",
      balanceCoins: 0,
      balanceEarnings: 0,
    };
  }
  ensureContextCache(ctx);

  try {
    const res = await callAuthedUnary(store, WalletService.method.claimDailyBonus, {});
    const granted = safeInt(res.coins);
    const balance = mapBalance(res.balance);
    return {
      ok: true,
      message:
        granted > 0
          ? `ログインボーナス ${formatCoinsLabel(granted)} を受け取りました！`
          : "今日のボーナスを受け取りました！",
      error: "",
      balanceCoins: balance.coins,
      balanceEarnings: balance.earnings,
    };
  } catch (error) {
    return {
      ok: false,
      message: "",
      error: toWalletErrorMessage(error),
      balanceCoins: 0,
      balanceEarnings: 0,
    };
  }
}

/** Updates or clears monthly spending limit, enforcing under-18 ceiling safety before RPC. */
export async function walletSetSpendingLimit(
  args: [number, boolean, boolean],
  store: Store,
): Promise<WalletActionReply> {
  const [rawLimitYen, clearLimit, argMinor] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      message: "",
      error: "ログインが必要です。",
      balanceCoins: 0,
      balanceEarnings: 0,
    };
  }
  ensureContextCache(ctx);

  const minor = Boolean(argMinor) || cachedMinor;

  if (minor && clearLimit) {
    return {
      ok: false,
      message: "",
      error: "18歳未満のアカウントでは利用上限を解除できません。",
      balanceCoins: 0,
      balanceEarnings: 0,
    };
  }

  const limitYen = Math.trunc(Number.isFinite(rawLimitYen) ? rawLimitYen : -1);
  if (!clearLimit && (limitYen < 0 || limitYen > MAX_SPENDING_LIMIT_YEN)) {
    return {
      ok: false,
      message: "",
      error: "利用上限は 0 〜 100,000,000 円の範囲で入力してください。",
      balanceCoins: 0,
      balanceEarnings: 0,
    };
  }

  if (minor && !clearLimit && cachedCeilingYen > 0 && limitYen > cachedCeilingYen) {
    return {
      ok: false,
      message: "",
      error: `18歳未満のアカウントでは ${formatMoneyLabel(cachedCeilingYen, "JPY")} 以下の上限のみ設定できます。`,
      balanceCoins: 0,
      balanceEarnings: 0,
    };
  }

  try {
    const res = await callAuthedUnary(store, WalletService.method.setSpendingLimit, {
      limitYen: clearLimit ? undefined : BigInt(limitYen),
    });
    const lim = mapSpendingLimit(res.limit);
    if (lim.hasCeiling) cachedCeilingYen = lim.ceilingYen;
    return {
      ok: true,
      message: lim.hasOwnLimit
        ? `今月の利用上限を ${formatMoneyLabel(lim.ownLimitYen, "JPY")} に設定しました。`
        : "自分で設定した利用上限を解除しました。",
      error: "",
      balanceCoins: 0,
      balanceEarnings: 0,
    };
  } catch (error) {
    return {
      ok: false,
      message: "",
      error: toWalletErrorMessage(error),
      balanceCoins: 0,
      balanceEarnings: 0,
    };
  }
}

/** Starts buying a coin bundle, blocking minors cleanly before any RPC call. */
export async function walletStartPurchase(
  args: [string, string, boolean, number],
  store: Store,
): Promise<WalletPurchaseReply> {
  const [rawPackageId, rawProvider, argMinor, rawNowMs] = args;
  const packageId = typeof rawPackageId === "string" ? rawPackageId.trim() : "";
  const provider = typeof rawProvider === "string" ? rawProvider.trim() : "";
  const nowMs = typeof rawNowMs === "number" ? rawNowMs : 0;

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      purchaseId: "",
      status: "",
      statusLabel: "",
      checkoutUrl: "",
      coinsAdded: 0,
      balanceCoins: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  ensureContextCache(ctx);

  const minor = Boolean(argMinor) || cachedMinor;
  if (minor) {
    return {
      ok: false,
      purchaseId: "",
      status: "",
      statusLabel: "",
      checkoutUrl: "",
      coinsAdded: 0,
      balanceCoins: 0,
      message: "",
      error: "未成年保護モードが有効なため、コインの購入はできません。",
    };
  }

  if (!packageId) {
    return {
      ok: false,
      purchaseId: "",
      status: "",
      statusLabel: "",
      checkoutUrl: "",
      coinsAdded: 0,
      balanceCoins: 0,
      message: "",
      error: "購入するコインパックを選択してください。",
    };
  }

  try {
    const res = await callAuthedUnary(store, WalletService.method.startPurchase, {
      packageId,
      provider,
      idempotencyKey: makeIdempotencyKey("buy", ctx.accountId, nowMs),
    });
    const p = res.purchase ? mapPurchase(res.purchase) : null;
    const balanceCoins = safeInt(res.balance?.coins);
    const coinsAdded = p && p.status === "completed" ? p.totalCoins : 0;
    const message =
      p?.status === "completed"
        ? `${formatCoinsLabel(p.totalCoins)} を購入しました！`
        : p?.checkoutUrl
          ? "決済ページを作成しました。お支払い後に確認してください。"
          : "購入処理を開始しました。";
    return {
      ok: true,
      purchaseId: p?.id ?? "",
      status: p?.status ?? "pending",
      statusLabel: p?.statusLabel ?? "支払い待ち",
      checkoutUrl: p?.checkoutUrl ?? "",
      coinsAdded,
      balanceCoins,
      message,
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      purchaseId: "",
      status: "",
      statusLabel: "",
      checkoutUrl: "",
      coinsAdded: 0,
      balanceCoins: 0,
      message: "",
      error: toWalletErrorMessage(error),
    };
  }
}

/** Confirms a pending purchase with the payment provider (blocked for minors). */
export async function walletConfirmPurchase(
  args: [string, string, boolean],
  store: Store,
): Promise<WalletPurchaseReply> {
  const [rawPurchaseId, rawProof, argMinor] = args;
  const purchaseId = typeof rawPurchaseId === "string" ? rawPurchaseId.trim() : "";
  const providerProof = typeof rawProof === "string" ? rawProof.trim() : "";

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      purchaseId: "",
      status: "",
      statusLabel: "",
      checkoutUrl: "",
      coinsAdded: 0,
      balanceCoins: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  ensureContextCache(ctx);

  const minor = Boolean(argMinor) || cachedMinor;
  if (minor) {
    return {
      ok: false,
      purchaseId: "",
      status: "",
      statusLabel: "",
      checkoutUrl: "",
      coinsAdded: 0,
      balanceCoins: 0,
      message: "",
      error: "未成年保護モードが有効なため、購入の確定操作はできません。",
    };
  }

  if (!purchaseId) {
    return {
      ok: false,
      purchaseId: "",
      status: "",
      statusLabel: "",
      checkoutUrl: "",
      coinsAdded: 0,
      balanceCoins: 0,
      message: "",
      error: "購入IDが指定されていません。",
    };
  }

  try {
    const res = await callAuthedUnary(store, WalletService.method.confirmPurchase, {
      purchaseId,
      providerProof,
    });
    const p = res.purchase ? mapPurchase(res.purchase) : null;
    const balanceCoins = safeInt(res.balance?.coins);
    const coinsAdded = p?.status === "completed" ? p.totalCoins : 0;
    const message =
      p?.status === "completed"
        ? `お支払いが確認され、${formatCoinsLabel(p.totalCoins)} が付与されました！`
        : p?.status === "pending"
          ? "まだお支払いの確認中です。決済完了後にもう一度確認してください。"
          : `購入状態: ${p?.statusLabel ?? "確認済み"}`;
    return {
      ok: true,
      purchaseId: p?.id ?? purchaseId,
      status: p?.status ?? "",
      statusLabel: p?.statusLabel ?? "",
      checkoutUrl: p?.checkoutUrl ?? "",
      coinsAdded,
      balanceCoins,
      message,
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      purchaseId,
      status: "",
      statusLabel: "",
      checkoutUrl: "",
      coinsAdded: 0,
      balanceCoins: 0,
      message: "",
      error: toWalletErrorMessage(error),
    };
  }
}

/** Cancels a pending coin purchase. */
export async function walletCancelPurchase(
  args: [string],
  store: Store,
): Promise<WalletPurchaseReply> {
  const purchaseId = typeof args[0] === "string" ? args[0].trim() : "";
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      purchaseId: "",
      status: "",
      statusLabel: "",
      checkoutUrl: "",
      coinsAdded: 0,
      balanceCoins: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  ensureContextCache(ctx);

  if (!purchaseId) {
    return {
      ok: false,
      purchaseId: "",
      status: "",
      statusLabel: "",
      checkoutUrl: "",
      coinsAdded: 0,
      balanceCoins: 0,
      message: "",
      error: "購入IDが指定されていません。",
    };
  }

  try {
    const res = await callAuthedUnary(store, WalletService.method.cancelPurchase, { purchaseId });
    const p = res.purchase ? mapPurchase(res.purchase) : null;
    return {
      ok: true,
      purchaseId: p?.id ?? purchaseId,
      status: p?.status ?? "cancelled",
      statusLabel: p?.statusLabel ?? "キャンセル",
      checkoutUrl: "",
      coinsAdded: 0,
      balanceCoins: 0,
      message: "購入をキャンセルしました。",
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      purchaseId,
      status: "",
      statusLabel: "",
      checkoutUrl: "",
      coinsAdded: 0,
      balanceCoins: 0,
      message: "",
      error: toWalletErrorMessage(error),
    };
  }
}

/** Manages Tokuly Pass subscription (`subscribe` / `cancel` / `restore`), blocking minors on subscribe. */
export async function walletManagePass(
  args: [string, string, string, boolean, number],
  store: Store,
): Promise<WalletPassReply> {
  const [rawAction, rawPlanId, rawProvider, argMinor, rawNowMs] = args;
  const action = rawAction === "cancel" || rawAction === "restore" ? rawAction : "subscribe";
  const planId =
    typeof rawPlanId === "string" && rawPlanId.trim() ? rawPlanId.trim() : "pass_monthly";
  const provider = typeof rawProvider === "string" ? rawProvider.trim() : "";
  const nowMs = typeof rawNowMs === "number" ? rawNowMs : 0;

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      active: false,
      planId: "",
      planName: "未加入",
      status: "none",
      statusLabel: "未加入",
      autoRenew: false,
      message: "",
      error: "ログインが必要です。",
    };
  }
  ensureContextCache(ctx);

  const minor = Boolean(argMinor) || cachedMinor;
  if (action === "subscribe" && minor) {
    return {
      ok: false,
      active: false,
      planId: "",
      planName: "未加入",
      status: "none",
      statusLabel: "未加入",
      autoRenew: false,
      message: "",
      error: "未成年保護モードが有効なため、Tokuly Pass の有料プランには加入できません。",
    };
  }

  const tpl = findPassTemplate(planId);
  if (action === "subscribe" && !tpl) {
    return {
      ok: false,
      active: false,
      planId: "",
      planName: "未加入",
      status: "none",
      statusLabel: "未加入",
      autoRenew: false,
      message: "",
      error: "選択された Tokuly Pass プランが見つかりませんでした。",
    };
  }

  try {
    if (action === "subscribe" && tpl) {
      const [balRes, pkgRes] = await Promise.all([
        callAuthedUnary(store, WalletService.method.getBalance, {}),
        callAuthedUnary(store, WalletService.method.listCoinPackages, {}),
      ]);
      void balRes;
      const matchingPkg = pkgRes.packages.find(
        (pkg) => pkg.sku === tpl.id || pkg.id === tpl.id || pkg.sku.includes(tpl.id),
      );
      if (matchingPkg) {
        const purchase = await callAuthedUnary(store, WalletService.method.startPurchase, {
          packageId: matchingPkg.id,
          provider,
          idempotencyKey: makeIdempotencyKey("pass", ctx.accountId, nowMs),
        });
        if (purchase.purchase?.status === PurchaseStatus.FAILED) {
          return {
            ok: false,
            active: false,
            planId: "",
            planName: "未加入",
            status: "none",
            statusLabel: "未加入",
            autoRenew: false,
            message: "",
            error: "Tokuly Pass の決済に失敗しました。",
          };
        }
      }

      const periodMs = tpl.id === "pass_yearly" ? 365 * 86_400_000 : 30 * 86_400_000;
      const nextState: StoredPassState = {
        active: true,
        planId: tpl.id,
        status: "active",
        autoRenew: true,
        renewsAtMs: nowMs > 0 ? nowMs + periodMs : 0,
      };
      writeStoredPassState(store, ctx, nextState);
      return {
        ok: true,
        active: true,
        planId: tpl.id,
        planName: tpl.name,
        status: nextState.status,
        statusLabel: passStatusLabel(nextState),
        autoRenew: true,
        message: `${tpl.name} に加入しました！`,
        error: "",
      };
    }

    if (action === "cancel") {
      await callAuthedUnary(store, WalletService.method.getBalance, {});
      const current = readStoredPassState(store, ctx);
      const nextState: StoredPassState = {
        active: false,
        planId: current.planId,
        status: current.active || current.planId ? "cancelled" : "none",
        autoRenew: false,
        renewsAtMs: current.renewsAtMs,
      };
      writeStoredPassState(store, ctx, nextState);
      const plan = findPassTemplate(nextState.planId);
      return {
        ok: true,
        active: false,
        planId: nextState.planId,
        planName: plan?.name ?? "未加入",
        status: nextState.status,
        statusLabel: passStatusLabel(nextState),
        autoRenew: false,
        message: "Tokuly Pass の自動更新を停止しました。",
        error: "",
      };
    }

    // action === "restore"
    const [purchasesRes, meRes] = await Promise.allSettled([
      callAuthedUnary(store, WalletService.method.listPurchases, {
        page: { limit: 20, cursor: "" },
      }),
      callAuthedUnary(store, AccountService.method.getMe, {}),
    ]);
    for (const res of [purchasesRes, meRes]) {
      if (res.status === "rejected" && isBakeError(res.reason)) throw res.reason;
    }
    if (purchasesRes.status === "rejected" && !isOptionalNotFound(purchasesRes.reason)) {
      return {
        ok: false,
        active: false,
        planId: "",
        planName: "未加入",
        status: "none",
        statusLabel: "未加入",
        autoRenew: false,
        message: "",
        error: toWalletErrorMessage(purchasesRes.reason),
      };
    }

    const me = meRes.status === "fulfilled" ? meRes.value.me : undefined;
    const purchases = purchasesRes.status === "fulfilled" ? purchasesRes.value.purchases : [];
    const effective = resolvePassEffectiveState(store, ctx, me?.features ?? {}, purchases);
    if (effective.active) {
      writeStoredPassState(store, ctx, effective);
    }
    const activePlan = findPassTemplate(effective.planId);
    return {
      ok: true,
      active: effective.active,
      planId: effective.planId,
      planName: effective.active ? (activePlan?.name ?? "Tokuly Pass") : "未加入",
      status: effective.status,
      statusLabel: passStatusLabel(effective),
      autoRenew: effective.autoRenew,
      message: effective.active
        ? `${activePlan?.name ?? "Tokuly Pass"} の利用状態を復元しました。`
        : "復元できる有効な Tokuly Pass の加入記録は見つかりませんでした。",
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      active: false,
      planId: "",
      planName: "未加入",
      status: "none",
      statusLabel: "未加入",
      autoRenew: false,
      message: "",
      error: toWalletErrorMessage(error),
    };
  }
}

/** Configures default payout account details (blocked cleanly for minors). */
export async function walletSavePayoutAccount(
  args: [number, string, string, boolean, number],
  store: Store,
): Promise<WalletActionReply> {
  const [rawMethod, rawDest, rawNote, argMinor, rawNowMs] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      message: "",
      error: "ログインが必要です。",
      balanceCoins: 0,
      balanceEarnings: 0,
    };
  }
  ensureContextCache(ctx);

  const minor = Boolean(argMinor) || cachedMinor;
  if (minor) {
    return {
      ok: false,
      message: "",
      error: "未成年保護モードが有効なため、出金先口座の設定はできません。",
      balanceCoins: 0,
      balanceEarnings: 0,
    };
  }

  const method = Math.trunc(Number.isFinite(rawMethod) ? rawMethod : PayoutMethod.UNSPECIFIED);
  if (
    method !== PayoutMethod.BANK_TRANSFER &&
    method !== PayoutMethod.PAYPAL &&
    method !== PayoutMethod.GIFT_CARD &&
    method !== PayoutMethod.OTHER
  ) {
    return {
      ok: false,
      message: "",
      error: "受け取り方法を選択してください。",
      balanceCoins: 0,
      balanceEarnings: 0,
    };
  }

  const destination = typeof rawDest === "string" ? rawDest.trim() : "";
  if (!destination || Array.from(destination).length > PAYOUT_TEXT_MAX) {
    return {
      ok: false,
      message: "",
      error: "受け取り先情報を1〜500文字で入力してください。",
      balanceCoins: 0,
      balanceEarnings: 0,
    };
  }

  const note = typeof rawNote === "string" ? rawNote.trim() : "";
  if (Array.from(note).length > PAYOUT_TEXT_MAX) {
    return {
      ok: false,
      message: "",
      error: "メモは500文字以内で入力してください。",
      balanceCoins: 0,
      balanceEarnings: 0,
    };
  }

  const nowMs = typeof rawNowMs === "number" && Number.isFinite(rawNowMs) ? rawNowMs : 0;
  const saved = writeStoredPayoutAccount(store, ctx, {
    method,
    destination,
    note,
    updatedAtMs: nowMs,
  });

  return {
    ok: true,
    message: `受け取り口座（${saved.methodLabel}）を保存しました。`,
    error: "",
    balanceCoins: 0,
    balanceEarnings: 0,
  };
}

/** Requests a creator earnings payout, blocking minors cleanly before RPC. */
export async function walletRequestPayout(
  args: [number, number, string, string, boolean, number],
  store: Store,
): Promise<WalletPayoutReply> {
  const [rawCoins, rawMethod, rawDest, rawNote, argMinor, rawNowMs] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      payoutId: "",
      status: "",
      statusLabel: "",
      coins: 0,
      payoutLabel: "",
      balanceEarnings: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  ensureContextCache(ctx);

  const minor = Boolean(argMinor) || cachedMinor;
  if (minor) {
    return {
      ok: false,
      payoutId: "",
      status: "",
      statusLabel: "",
      coins: 0,
      payoutLabel: "",
      balanceEarnings: 0,
      message: "",
      error: "未成年保護モードが有効なため、収益の出金申請はできません。",
    };
  }

  const coins = Math.trunc(Number.isFinite(rawCoins) ? rawCoins : 0);
  if (coins < 1 || coins > MAX_PAYOUT_COINS) {
    return {
      ok: false,
      payoutId: "",
      status: "",
      statusLabel: "",
      coins: 0,
      payoutLabel: "",
      balanceEarnings: 0,
      message: "",
      error: "出金するコイン数を1以上で正しく入力してください。",
    };
  }

  const method = Math.trunc(Number.isFinite(rawMethod) ? rawMethod : PayoutMethod.UNSPECIFIED);
  if (
    method !== PayoutMethod.BANK_TRANSFER &&
    method !== PayoutMethod.PAYPAL &&
    method !== PayoutMethod.GIFT_CARD &&
    method !== PayoutMethod.OTHER
  ) {
    return {
      ok: false,
      payoutId: "",
      status: "",
      statusLabel: "",
      coins: 0,
      payoutLabel: "",
      balanceEarnings: 0,
      message: "",
      error: "受け取り方法を選択してください。",
    };
  }

  const destination = typeof rawDest === "string" ? rawDest.trim() : "";
  if (!destination || Array.from(destination).length > PAYOUT_TEXT_MAX) {
    return {
      ok: false,
      payoutId: "",
      status: "",
      statusLabel: "",
      coins: 0,
      payoutLabel: "",
      balanceEarnings: 0,
      message: "",
      error: "受け取り先情報を1〜500文字で入力してください。",
    };
  }

  const note = typeof rawNote === "string" ? rawNote.trim() : "";
  if (Array.from(note).length > PAYOUT_TEXT_MAX) {
    return {
      ok: false,
      payoutId: "",
      status: "",
      statusLabel: "",
      coins: 0,
      payoutLabel: "",
      balanceEarnings: 0,
      message: "",
      error: "運営へのメッセージは500文字以内で入力してください。",
    };
  }

  const nowMs = typeof rawNowMs === "number" ? rawNowMs : 0;

  try {
    const res = await callAuthedUnary(store, EarningsService.method.requestPayout, {
      coins: BigInt(coins),
      method,
      destination,
      note,
      idempotencyKey: makeIdempotencyKey("pay", ctx.accountId, nowMs),
    });
    const payout = res.payout ? mapPayoutRequest(res.payout) : null;
    const balance = mapBalance(res.balance);
    writeStoredPayoutAccount(store, ctx, { method, destination, note, updatedAtMs: nowMs });
    return {
      ok: true,
      payoutId: payout?.id ?? "",
      status: payout?.status ?? "pending",
      statusLabel: payout?.statusLabel ?? "審査待ち",
      coins: payout?.coins ?? coins,
      payoutLabel: payout?.payoutLabel ?? "",
      balanceEarnings: balance.earnings,
      message: `${formatCoinsLabel(payout?.coins ?? coins)} の出金を申請しました！`,
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      payoutId: "",
      status: "",
      statusLabel: "",
      coins: 0,
      payoutLabel: "",
      balanceEarnings: 0,
      message: "",
      error: toWalletErrorMessage(error),
    };
  }
}

/** Withdraws a pending payout request and returns coins to earnings balance. */
export async function walletCancelPayout(args: [string], store: Store): Promise<WalletPayoutReply> {
  const payoutId = typeof args[0] === "string" ? args[0].trim() : "";
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      payoutId: "",
      status: "",
      statusLabel: "",
      coins: 0,
      payoutLabel: "",
      balanceEarnings: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  ensureContextCache(ctx);

  if (!payoutId) {
    return {
      ok: false,
      payoutId: "",
      status: "",
      statusLabel: "",
      coins: 0,
      payoutLabel: "",
      balanceEarnings: 0,
      message: "",
      error: "出金申請IDが指定されていません。",
    };
  }

  try {
    const res = await callAuthedUnary(store, EarningsService.method.cancelPayoutRequest, {
      payoutId,
    });
    const payout = res.payout ? mapPayoutRequest(res.payout) : null;
    const balance = mapBalance(res.balance);
    return {
      ok: true,
      payoutId: payout?.id ?? payoutId,
      status: payout?.status ?? "cancelled",
      statusLabel: payout?.statusLabel ?? "取り消し",
      coins: payout?.coins ?? 0,
      payoutLabel: payout?.payoutLabel ?? "",
      balanceEarnings: balance.earnings,
      message: "出金申請を取り消しました。コインは収益に戻ります。",
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      payoutId,
      status: "",
      statusLabel: "",
      coins: 0,
      payoutLabel: "",
      balanceEarnings: 0,
      message: "",
      error: toWalletErrorMessage(error),
    };
  }
}

/** Sends a live gift using coins, blocking minors cleanly before RPC. */
export async function walletSendGift(
  args: [string, number, string, boolean, number],
  store: Store,
): Promise<WalletGiftReply> {
  const [rawStreamId, rawCoins, rawMessage, argMinor, rawNowMs] = args;
  const streamId = typeof rawStreamId === "string" ? rawStreamId.trim() : "";
  const coins = Math.trunc(Number.isFinite(rawCoins) ? rawCoins : 0);
  const message = typeof rawMessage === "string" ? rawMessage.trim() : "";
  const nowMs = typeof rawNowMs === "number" ? rawNowMs : 0;

  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      giftId: "",
      coins: 0,
      balanceCoins: 0,
      message: "",
      error: "ログインが必要です。",
    };
  }
  ensureContextCache(ctx);

  const minor = Boolean(argMinor) || cachedMinor;
  if (minor) {
    return {
      ok: false,
      giftId: "",
      coins: 0,
      balanceCoins: 0,
      message: "",
      error: "未成年保護モードが有効なため、ギフト（投げ銭）の送信はできません。",
    };
  }

  if (!streamId) {
    return {
      ok: false,
      giftId: "",
      coins: 0,
      balanceCoins: 0,
      message: "",
      error: "配信IDを入力してください。",
    };
  }

  if (coins <= 0) {
    return {
      ok: false,
      giftId: "",
      coins: 0,
      balanceCoins: 0,
      message: "",
      error: "贈るコイン数を1以上で入力してください。",
    };
  }

  if (Array.from(message).length > GIFT_MESSAGE_MAX) {
    return {
      ok: false,
      giftId: "",
      coins: 0,
      balanceCoins: 0,
      message: "",
      error: "応援メッセージは200文字以内で入力してください。",
    };
  }

  try {
    const res = await callAuthedUnary(store, LiveGiftService.method.sendGift, {
      streamId,
      coins: BigInt(coins),
      message,
      idempotencyKey: makeIdempotencyKey("gft", ctx.accountId, nowMs),
    });
    const giftCoins = safeInt(res.gift?.coins) || coins;
    const balanceCoins = safeInt(res.balance);
    return {
      ok: true,
      giftId: res.gift?.id ?? "",
      coins: giftCoins,
      balanceCoins,
      message: `${formatCoinsLabel(giftCoins)} のギフトを贈りました！`,
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      giftId: "",
      coins: 0,
      balanceCoins: 0,
      message: "",
      error: toWalletErrorMessage(error),
    };
  }
}

export const walletHandlers = {
  walletLoadHome,
  walletLoadPass,
  walletLoadHistory,
  walletLoadPayouts,
  walletLoadGifts,
  walletClaimDailyBonus,
  walletSetSpendingLimit,
  walletStartPurchase,
  walletConfirmPurchase,
  walletCancelPurchase,
  walletManagePass,
  walletSavePayoutAccount,
  walletRequestPayout,
  walletCancelPayout,
  walletSendGift,
} as const;
