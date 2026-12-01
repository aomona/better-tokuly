import { clone, type MessageInitShape } from "@bufbuild/protobuf";
import type { Store } from "../../../app.contract.d.ts";
import { Platform, Visibility } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  AccountService,
  type AppearanceSettingsSchema,
  Audience,
  type DeckLayout,
  DeckLayoutSchema,
  type Me,
  type PrivacySettings,
  type PrivacySettingsSchema,
  type Settings,
  type ThemeColors,
  ThemeColorsSchema,
} from "../../../gen/tokuly/identity/v1/identity_pb.ts";
import {
  type Preferences,
  PreferencesService,
  PushPreview,
} from "../../../gen/tokuly/notify/v1/notify_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  type AuthContext,
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  okReply,
  type ReplyShape,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";

export interface SettingsNotifyCategory {
  category: string;
  label: string;
  description: string;
  inbox: boolean;
  push: boolean;
  inboxLocked: boolean;
}

export interface SettingsAllData {
  accountId: string;
  handle: string;
  displayName: string;
  email: string;
  emailVerified: boolean;
  hasPassword: boolean;
  totpEnabled: boolean;
  passkeyCount: number;
  locale: string;
  timeZone: string;
  birthdate: string;
  minor: boolean;
  deletionScheduled: boolean;
  deletionScheduledAtMs: number;
  deletionScheduledAtText: string;
  friendRequestsFrom: number;
  discoverableTo: number;
  friendListVisibleTo: number;
  footprintsVisibleTo: number;
  directMessagesFrom: number;
  callsFrom: number;
  defaultNoteVisibility: number;
  birthdayVisibleTo: number;
  birthdayShowYear: boolean;
  nearbyDiscoverable: boolean;
  shareBattery: boolean;
  shareActivity: boolean;
  shareOnlineStatus: boolean;
  sharePlaceLabels: boolean;
  shareNowPlaying: boolean;
  recordHistory: boolean;
  locationHistoryDays: number;
  shareViews: boolean;
  theme: string;
  mapStyle: string;
  accentColor: string;
  dopamineLevel: number;
  sounds: boolean;
  haptics: boolean;
  distanceUnit: string;
  autoplay: boolean;
  pushPreview: number;
  quietHoursEnabled: boolean;
  quietStartMinute: number;
  quietEndMinute: number;
  quietNow: boolean;
  pushPaused: boolean;
  pushPauseUntilText: string;
  notifyTimeZone: string;
  notifyCategories: SettingsNotifyCategory[];
  error: string;
}

export interface SettingsSecuritySession {
  id: string;
  deviceName: string;
  platformLabel: string;
  ip: string;
  location: string;
  lastActiveMs: number;
  lastActiveText: string;
  current: boolean;
  addedBySwitch: boolean;
  parked: boolean;
}

export interface SettingsSecurityPasskey {
  id: string;
  name: string;
  createdAtMs: number;
  createdAtText: string;
  lastUsedAtMs: number;
  lastUsedAtText: string;
}

export interface SettingsSecurityEvent {
  id: string;
  type: string;
  typeLabel: string;
  ip: string;
  deviceName: string;
  location: string;
  createdAtMs: number;
  createdAtText: string;
}

export interface SettingsSecurityData {
  totpEnabled: boolean;
  hasPassword: boolean;
  passkeyCount: number;
  sessions: SettingsSecuritySession[];
  passkeys: SettingsSecurityPasskey[];
  events: SettingsSecurityEvent[];
  error: string;
}

export interface SettingsBeginTotpReply {
  ok: boolean;
  secret: string;
  otpauthUrl: string;
  error: string;
}

export interface SettingsEnableTotpReply {
  ok: boolean;
  recoveryCodes: string[];
  error: string;
}

export interface SettingsDeletionReply {
  ok: boolean;
  deletionScheduledAtMs: number;
  deletionScheduledAtText: string;
  error: string;
}

export interface SettingsExportReply {
  ok: boolean;
  exportId: string;
  error: string;
}

type PrivacyInit = MessageInitShape<typeof PrivacySettingsSchema>;
type AppearanceInit = MessageInitShape<typeof AppearanceSettingsSchema>;

interface CachedPrivacyState {
  friendRequestsFrom: number;
  friendListVisibleTo: number;
  footprintsVisibleTo: number;
  nearbyDiscoverable: boolean;
  shareBattery: boolean;
  shareActivity: boolean;
  shareOnlineStatus: boolean;
  sharePlaceLabels: boolean;
  shareNowPlaying: boolean;
  locationHistoryDays: number;
  recordHistory: boolean;
  shareViews: boolean;
  directMessagesFrom: number;
  callsFrom: number;
  defaultNoteVisibility: number;
  birthdayVisibleTo: number;
  birthdayShowYear: boolean;
  discoverableTo: number;
}

interface CachedAppearanceState {
  theme: string;
  mapStyle: string;
  accentColor: string;
  dopamineLevel: number;
  sounds: boolean;
  haptics: boolean;
  distanceUnit: string;
  autoplay: boolean;
  customColors: ThemeColors | undefined;
  deck: DeckLayout | undefined;
}

let cachedOwnerKey = "";
let cachedPrivacy: CachedPrivacyState | null = null;
let cachedAppearance: CachedAppearanceState | null = null;
let cachedNotifyCategories: SettingsNotifyCategory[] | null = null;
let cachedMinor = false;
let cachedHasPassword: boolean | null = null;
let cachedTotpEnabled = false;
let updateQueue: Promise<void> = Promise.resolve();

function resetSettingsCache(): void {
  cachedOwnerKey = "";
  cachedPrivacy = null;
  cachedAppearance = null;
  cachedNotifyCategories = null;
  cachedMinor = false;
  cachedHasPassword = null;
  cachedTotpEnabled = false;
  updateQueue = Promise.resolve();
}

registerForget("settings", resetSettingsCache);

function contextOwnerKey(ctx: AuthContext): string {
  return `${ctx.serverUrl}:${ctx.accountId}:${ctx.authGen}`;
}

function ensureContextCache(ctx: AuthContext): void {
  const key = contextOwnerKey(ctx);
  if (key !== cachedOwnerKey) {
    cachedOwnerKey = key;
    cachedPrivacy = null;
    cachedAppearance = null;
    cachedNotifyCategories = null;
    cachedMinor = false;
    cachedHasPassword = null;
    cachedTotpEnabled = false;
  }
}

function isSameActiveContext(store: Store, ctx: AuthContext): boolean {
  const current = activeAuthContext(store);
  return (
    current !== null &&
    current.serverUrl === ctx.serverUrl &&
    current.accountId === ctx.accountId &&
    current.authGen === ctx.authGen
  );
}

const SETTINGS_ERROR_MESSAGES_JA: Record<string, string> = {
  SETTING_RESTRICTED: "18歳未満のアカウントではこの公開範囲には変更できません。",
  BIRTHDAY_YEAR_RESTRICTED:
    "18歳未満のアカウントでは誕生日を全体に公開したまま生まれ年を表示できません。",
  SETTINGS_INVALID: "設定内容が正しくありません。入力値を確認してください。",
  PASSWORD_TOO_LONG: "パスワードが長すぎます。",
  PASSWORD_TOO_WEAK: "より安全なパスワードを設定してください。",
  EMAIL_INVALID: "有効なメールアドレスを入力してください。",
  EMAIL_UNCHANGED: "現在登録されているメールアドレスと同じです。",
  SESSION_NOT_FOUND: "このデバイスはすでにログアウトしています。",
  TOTP_SETUP_EXPIRED: "セットアップの有効期限が切れました。最初からやり直してください。",
  TOTP_NOT_ENABLED: "2段階認証は現在オフになっています。",
  CATEGORY_LOCKED: "セキュリティ・アカウント通知の受信トレイはオフにできません。",
  QUIET_HOURS_INVALID: "おやすみ時間の指定が正しくありません。",
  PUSH_PREVIEW_INVALID: "通知プレビューの設定値が正しくありません。",
  PAUSE_DURATION_INVALID: "通知の一時停止時間が正しくありません。",
};

function toSettingsErrorMessage(error: unknown): string {
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = SETTINGS_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function settingsErrReply(error: unknown): ReplyShape {
  if (isBakeError(error)) throw error;
  return { ok: false, error: toSettingsErrorMessage(error) };
}

function isOptionalNotFound(error: unknown): boolean {
  return (
    error instanceof RpcError &&
    (error.code === "not_found" || error.code === "unimplemented" || error.status === 404)
  );
}

const DEFAULT_NOTIFY_CATEGORIES: SettingsNotifyCategory[] = [
  {
    category: "social",
    label: "ともだち・リクエスト",
    description: "ともだちリクエストや承認のお知らせ",
    inbox: true,
    push: true,
    inboxLocked: false,
  },
  {
    category: "chat",
    label: "チャット・通話",
    description: "新着メッセージや着信のお知らせ",
    inbox: true,
    push: true,
    inboxLocked: false,
  },
  {
    category: "geo",
    label: "マップ・集まり",
    description: "集合中やライブシェアのお知らせ",
    inbox: true,
    push: true,
    inboxLocked: false,
  },
  {
    category: "notes",
    label: "ノート・タイムライン",
    description: "メンションや投稿へのリアクション",
    inbox: true,
    push: true,
    inboxLocked: false,
  },
  {
    category: "system",
    label: "アカウント・セキュリティ",
    description: "ログインや設定変更などの重要なお知らせ",
    inbox: true,
    push: true,
    inboxLocked: true,
  },
];

function defaultPrivacyState(minor: boolean): CachedPrivacyState {
  return {
    friendRequestsFrom: minor ? Audience.FRIENDS_OF_FRIENDS : Audience.EVERYONE,
    discoverableTo: minor ? Audience.FRIENDS_OF_FRIENDS : Audience.EVERYONE,
    friendListVisibleTo: Audience.FRIENDS,
    footprintsVisibleTo: Audience.FRIENDS,
    directMessagesFrom: Audience.FRIENDS,
    callsFrom: Audience.FRIENDS,
    defaultNoteVisibility: minor ? Visibility.FOLLOWERS : Visibility.PUBLIC,
    birthdayVisibleTo: Audience.NOBODY,
    birthdayShowYear: false,
    nearbyDiscoverable: false,
    shareBattery: true,
    shareActivity: true,
    shareOnlineStatus: true,
    sharePlaceLabels: true,
    shareNowPlaying: true,
    recordHistory: true,
    locationHistoryDays: 30,
    shareViews: true,
  };
}

function defaultAppearanceState(): CachedAppearanceState {
  return {
    theme: "system",
    mapStyle: "tokuly",
    accentColor: "#633ee8",
    dopamineLevel: 3,
    sounds: true,
    haptics: true,
    distanceUnit: "km",
    autoplay: true,
    customColors: undefined,
    deck: undefined,
  };
}

function normalizePrivacy(p: PrivacySettings | undefined, minor: boolean): CachedPrivacyState {
  const def = defaultPrivacyState(minor);
  if (!p) return def;
  const pickAudience = (val: number | undefined, fallback: number): number =>
    val && val !== Audience.UNSPECIFIED ? val : fallback;
  const noteVis =
    p.defaultNoteVisibility !== Visibility.UNSPECIFIED
      ? p.defaultNoteVisibility
      : def.defaultNoteVisibility;
  const days = safeInt(p.locationHistoryDays);
  return {
    friendRequestsFrom: pickAudience(p.friendRequestsFrom, def.friendRequestsFrom),
    discoverableTo: pickAudience(p.discoverableTo, def.discoverableTo),
    friendListVisibleTo: pickAudience(p.friendListVisibleTo, def.friendListVisibleTo),
    footprintsVisibleTo: pickAudience(p.footprintsVisibleTo, def.footprintsVisibleTo),
    directMessagesFrom: pickAudience(p.directMessagesFrom, def.directMessagesFrom),
    callsFrom: pickAudience(p.callsFrom, def.callsFrom),
    defaultNoteVisibility: noteVis,
    birthdayVisibleTo: pickAudience(p.birthdayVisibleTo, def.birthdayVisibleTo),
    birthdayShowYear: Boolean(p.birthdayShowYear),
    nearbyDiscoverable: Boolean(p.nearbyDiscoverable),
    shareBattery: p.shareBattery ?? def.shareBattery,
    shareActivity: p.shareActivity ?? def.shareActivity,
    shareOnlineStatus: p.shareOnlineStatus ?? def.shareOnlineStatus,
    sharePlaceLabels: p.sharePlaceLabels ?? def.sharePlaceLabels,
    shareNowPlaying: p.shareNowPlaying ?? def.shareNowPlaying,
    recordHistory: p.recordHistory ?? def.recordHistory,
    locationHistoryDays: days >= 0 ? days : def.locationHistoryDays,
    shareViews: p.shareViews ?? def.shareViews,
  };
}

function normalizeAppearance(a: Settings["appearance"] | undefined): CachedAppearanceState {
  const def = defaultAppearanceState();
  if (!a) return def;
  const level = safeInt(a.dopamineLevel);
  return {
    theme: a.theme || def.theme,
    mapStyle: a.mapStyle || def.mapStyle,
    accentColor: a.accentColor || def.accentColor,
    dopamineLevel: level >= 0 && level <= 5 ? level : def.dopamineLevel,
    sounds: a.sounds ?? def.sounds,
    haptics: a.haptics ?? def.haptics,
    distanceUnit: a.distanceUnit || def.distanceUnit,
    autoplay: a.autoplay ?? def.autoplay,
    customColors: a.customColors,
    deck: a.deck,
  };
}

function normalizeNotifyCategories(prefs: Preferences | undefined): SettingsNotifyCategory[] {
  if (!prefs?.categories?.length) {
    return DEFAULT_NOTIFY_CATEGORIES.map((c) => ({ ...c }));
  }
  return prefs.categories.map((cat) => ({
    category: cat.category || "",
    label: cat.label || cat.category || "",
    description: cat.description || "",
    inbox: Boolean(cat.inbox),
    push: Boolean(cat.push),
    inboxLocked: Boolean(cat.inboxLocked),
  }));
}

function emptySettingsAll(error: string): SettingsAllData {
  const p = defaultPrivacyState(false);
  const a = defaultAppearanceState();
  return {
    accountId: "",
    handle: "",
    displayName: "",
    email: "",
    emailVerified: false,
    hasPassword: false,
    totpEnabled: false,
    passkeyCount: 0,
    locale: "ja",
    timeZone: "Asia/Tokyo",
    birthdate: "",
    minor: false,
    deletionScheduled: false,
    deletionScheduledAtMs: 0,
    deletionScheduledAtText: "",
    friendRequestsFrom: p.friendRequestsFrom,
    discoverableTo: p.discoverableTo,
    friendListVisibleTo: p.friendListVisibleTo,
    footprintsVisibleTo: p.footprintsVisibleTo,
    directMessagesFrom: p.directMessagesFrom,
    callsFrom: p.callsFrom,
    defaultNoteVisibility: p.defaultNoteVisibility,
    birthdayVisibleTo: p.birthdayVisibleTo,
    birthdayShowYear: p.birthdayShowYear,
    nearbyDiscoverable: p.nearbyDiscoverable,
    shareBattery: p.shareBattery,
    shareActivity: p.shareActivity,
    shareOnlineStatus: p.shareOnlineStatus,
    sharePlaceLabels: p.sharePlaceLabels,
    shareNowPlaying: p.shareNowPlaying,
    recordHistory: p.recordHistory,
    locationHistoryDays: p.locationHistoryDays,
    shareViews: p.shareViews,
    theme: a.theme,
    mapStyle: a.mapStyle,
    accentColor: a.accentColor,
    dopamineLevel: a.dopamineLevel,
    sounds: a.sounds,
    haptics: a.haptics,
    distanceUnit: a.distanceUnit,
    autoplay: a.autoplay,
    pushPreview: PushPreview.FULL,
    quietHoursEnabled: false,
    quietStartMinute: 1320,
    quietEndMinute: 420,
    quietNow: false,
    pushPaused: false,
    pushPauseUntilText: "",
    notifyTimeZone: "Asia/Tokyo",
    notifyCategories: [],
    error,
  };
}

function buildSettingsAll(
  ctx: AuthContext,
  me: Me | undefined,
  settings: Settings | undefined,
  prefs: Preferences | undefined,
  error = "",
): SettingsAllData {
  const minor = Boolean(me?.minor);
  const p = normalizePrivacy(settings?.privacy, minor);
  const a = normalizeAppearance(settings?.appearance);
  const deletionMs = timestampToEpochMs(me?.deletionScheduledAt);
  const pushPauseMs = timestampToEpochMs(prefs?.pushPause?.until);
  const preview =
    prefs?.pushPreview !== undefined && prefs.pushPreview !== PushPreview.UNSPECIFIED
      ? prefs.pushPreview
      : minor
        ? PushPreview.SENDER_ONLY
        : PushPreview.FULL;
  const categories = normalizeNotifyCategories(prefs);

  ensureContextCache(ctx);
  cachedMinor = minor;
  cachedHasPassword = me ? Boolean(me.hasPassword) : cachedHasPassword;
  cachedTotpEnabled = me ? Boolean(me.totpEnabled) : cachedTotpEnabled;
  cachedPrivacy = p;
  cachedAppearance = a;
  cachedNotifyCategories = categories;

  return {
    accountId: me?.user?.id || ctx.accountId,
    handle: me?.user?.handle || ctx.handle,
    displayName: me?.user?.displayName || ctx.handle,
    email: me?.email ?? "",
    emailVerified: Boolean(me?.emailVerified),
    hasPassword: Boolean(me?.hasPassword),
    totpEnabled: Boolean(me?.totpEnabled),
    passkeyCount: safeInt(me?.passkeyCount),
    locale: me?.locale || "ja",
    timeZone: me?.timeZone || "Asia/Tokyo",
    birthdate: me?.birthdate ?? "",
    minor,
    deletionScheduled: deletionMs > 0,
    deletionScheduledAtMs: deletionMs,
    deletionScheduledAtText: formatRelativeDate(deletionMs),
    friendRequestsFrom: p.friendRequestsFrom,
    discoverableTo: p.discoverableTo,
    friendListVisibleTo: p.friendListVisibleTo,
    footprintsVisibleTo: p.footprintsVisibleTo,
    directMessagesFrom: p.directMessagesFrom,
    callsFrom: p.callsFrom,
    defaultNoteVisibility: p.defaultNoteVisibility,
    birthdayVisibleTo: p.birthdayVisibleTo,
    birthdayShowYear: p.birthdayShowYear,
    nearbyDiscoverable: p.nearbyDiscoverable,
    shareBattery: p.shareBattery,
    shareActivity: p.shareActivity,
    shareOnlineStatus: p.shareOnlineStatus,
    sharePlaceLabels: p.sharePlaceLabels,
    shareNowPlaying: p.shareNowPlaying,
    recordHistory: p.recordHistory,
    locationHistoryDays: p.locationHistoryDays,
    shareViews: p.shareViews,
    theme: a.theme,
    mapStyle: a.mapStyle,
    accentColor: a.accentColor,
    dopamineLevel: a.dopamineLevel,
    sounds: a.sounds,
    haptics: a.haptics,
    distanceUnit: a.distanceUnit,
    autoplay: a.autoplay,
    pushPreview: preview,
    quietHoursEnabled: Boolean(prefs?.quietHours?.enabled),
    quietStartMinute: safeInt(prefs?.quietHours?.startMinute ?? 1320),
    quietEndMinute: safeInt(prefs?.quietHours?.endMinute ?? 420),
    quietNow: Boolean(prefs?.quietNow),
    pushPaused: Boolean(prefs?.pushPause?.paused),
    pushPauseUntilText: formatRelativeDate(pushPauseMs),
    notifyTimeZone: prefs?.timeZone || me?.timeZone || "Asia/Tokyo",
    notifyCategories: categories,
    error,
  };
}

function enqueueSettingsTask<T>(task: () => Promise<T>): Promise<T> {
  const next = updateQueue.then(task, task);
  updateQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function toPrivacyProtoInit(p: CachedPrivacyState): PrivacyInit {
  return {
    friendRequestsFrom: p.friendRequestsFrom,
    friendListVisibleTo: p.friendListVisibleTo,
    footprintsVisibleTo: p.footprintsVisibleTo,
    nearbyDiscoverable: p.nearbyDiscoverable,
    shareBattery: p.shareBattery,
    shareActivity: p.shareActivity,
    shareOnlineStatus: p.shareOnlineStatus,
    sharePlaceLabels: p.sharePlaceLabels,
    shareNowPlaying: p.shareNowPlaying,
    locationHistoryDays: p.locationHistoryDays,
    recordHistory: p.recordHistory,
    shareViews: p.shareViews,
    directMessagesFrom: p.directMessagesFrom,
    callsFrom: p.callsFrom,
    defaultNoteVisibility: p.defaultNoteVisibility,
    birthdayVisibleTo: p.birthdayVisibleTo,
    birthdayShowYear: p.birthdayShowYear,
    discoverableTo: p.discoverableTo,
  };
}

function toAppearanceProtoInit(a: CachedAppearanceState): AppearanceInit {
  return {
    theme: a.theme,
    mapStyle: a.mapStyle,
    accentColor: a.accentColor,
    dopamineLevel: a.dopamineLevel,
    sounds: a.sounds,
    haptics: a.haptics,
    distanceUnit: a.distanceUnit,
    autoplay: a.autoplay,
    customColors: a.customColors ? clone(ThemeColorsSchema, a.customColors) : undefined,
    deck: a.deck ? clone(DeckLayoutSchema, a.deck) : undefined,
  };
}

function formatPlatformLabel(platform: Platform): string {
  switch (platform) {
    case Platform.WEB:
      return "ブラウザ";
    case Platform.IOS:
      return "iPhone / iPad";
    case Platform.ANDROID:
      return "Android";
    case Platform.DESKTOP:
      return "デスクトップ";
    default:
      return "不明なデバイス";
  }
}

const SECURITY_EVENT_LABELS_JA: Record<string, string> = {
  SIGN_UP: "アカウントを作成しました",
  SIGN_IN: "ログインしました",
  SIGN_IN_FAILED: "ログインに失敗しました",
  SIGN_OUT: "ログアウトしました",
  PASSWORD_CHANGED: "パスワードを変更しました",
  PASSWORD_RESET: "パスワードをリセットしました",
  EMAIL_CHANGED: "メールアドレスを変更しました",
  EMAIL_CHANGE_REVERTED: "メールアドレス変更を取り消しました",
  PASSKEY_ADDED: "パスキーを追加しました",
  PASSKEY_REMOVED: "パスキーを削除しました",
  TOTP_ENABLED: "2段階認証をオンにしました",
  TOTP_DISABLED: "2段階認証をオフにしました",
  SESSION_REVOKED: "デバイスをログアウトさせました",
  DEVICE_LOGIN_APPROVED: "別デバイスのログインを承認しました",
  DEVICE_LOGIN_DENIED: "別デバイスのログインを拒否しました",
  ACCOUNT_SWITCHED: "アカウント切り替えでログインしました",
  DELETION_REQUESTED: "アカウント削除を予約しました",
  DELETION_CANCELLED: "アカウント削除をキャンセルしました",
  RECOVERY_CODE_USED: "リカバリーコードでログインしました",
  RECOVERY_CODES_REVOKED: "リカバリーコードが無効になりました",
  WEB_SIGN_IN_FROM_APP: "アプリからWebへログインしました",
};

function formatSecurityEventType(type: string): string {
  return SECURITY_EVENT_LABELS_JA[type] ?? (type || "セキュリティイベント");
}

function emptySecurityData(error: string): SettingsSecurityData {
  return {
    totpEnabled: false,
    hasPassword: false,
    passkeyCount: 0,
    sessions: [],
    passkeys: [],
    events: [],
    error,
  };
}

const VALID_AUDIENCES = new Set<number>([
  Audience.EVERYONE,
  Audience.FRIENDS_OF_FRIENDS,
  Audience.FRIENDS,
  Audience.NOBODY,
]);

const VALID_VISIBILITIES = new Set<number>([
  Visibility.PUBLIC,
  Visibility.FOLLOWERS,
  Visibility.FRIENDS,
  Visibility.PRIVATE,
]);

const VALID_HISTORY_DAYS = new Set<number>([0, 1, 7, 30, 90, 365]);

function validateMinorPrivacyRules(
  next: CachedPrivacyState,
  field: string,
  minor: boolean,
): string | null {
  if (!minor) return null;
  if (next.friendRequestsFrom === Audience.EVERYONE || next.discoverableTo === Audience.EVERYONE) {
    return "18歳未満のアカウントではこの公開範囲を「だれでも」に設定できません。";
  }
  if (next.birthdayVisibleTo === Audience.EVERYONE && next.birthdayShowYear) {
    if (field === "birthdayVisibleTo") {
      // Automatically hide birth year when narrowing/switching birthday audience to everyone.
      next.birthdayShowYear = false;
    } else {
      return "18歳未満のアカウントでは誕生日を全体に公開したまま生まれ年を表示できません。";
    }
  }
  return null;
}

function applyPrivacyFieldPatch(
  base: CachedPrivacyState,
  field: string,
  numValue: number,
  boolValue: boolean,
): { ok: true; next: CachedPrivacyState } | { ok: false; error: string } {
  const next = { ...base };
  switch (field) {
    case "friendRequestsFrom":
      if (!VALID_AUDIENCES.has(numValue) || numValue === Audience.FRIENDS) {
        return { ok: false, error: "ともだちリクエストの公開範囲が不正です。" };
      }
      next.friendRequestsFrom = numValue;
      return { ok: true, next };
    case "discoverableTo":
      if (!VALID_AUDIENCES.has(numValue) || numValue === Audience.FRIENDS) {
        return { ok: false, error: "検索公開範囲が不正です。" };
      }
      next.discoverableTo = numValue;
      return { ok: true, next };
    case "friendListVisibleTo":
    case "footprintsVisibleTo":
    case "directMessagesFrom":
    case "callsFrom":
      if (!VALID_AUDIENCES.has(numValue)) {
        return { ok: false, error: "公開範囲の値が不正です。" };
      }
      next[field] = numValue;
      return { ok: true, next };
    case "birthdayVisibleTo":
      if (
        numValue !== Audience.EVERYONE &&
        numValue !== Audience.FRIENDS &&
        numValue !== Audience.NOBODY
      ) {
        return { ok: false, error: "誕生日の公開範囲が不正です。" };
      }
      next.birthdayVisibleTo = numValue;
      return { ok: true, next };
    case "defaultNoteVisibility":
      if (!VALID_VISIBILITIES.has(numValue)) {
        return { ok: false, error: "ノートの既定公開範囲が不正です。" };
      }
      next.defaultNoteVisibility = numValue;
      return { ok: true, next };
    case "locationHistoryDays": {
      const days = Math.trunc(numValue);
      if (!VALID_HISTORY_DAYS.has(days) && days < 1) {
        return { ok: false, error: "位置履歴の保存期間が不正です。" };
      }
      next.locationHistoryDays = days;
      return { ok: true, next };
    }
    case "birthdayShowYear":
    case "nearbyDiscoverable":
    case "shareBattery":
    case "shareActivity":
    case "shareOnlineStatus":
    case "sharePlaceLabels":
    case "shareNowPlaying":
    case "recordHistory":
    case "shareViews":
      next[field] = Boolean(boolValue);
      return { ok: true, next };
    default:
      return { ok: false, error: `不明なプライバシー設定項目です: ${field}` };
  }
}

const VALID_THEMES = new Set(["system", "light", "dark"]);
const VALID_UNITS = new Set(["km", "mi"]);
const MAP_STYLE_RE = /^[A-Za-z0-9_-]{1,32}$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function applyAppearanceFieldPatch(
  base: CachedAppearanceState,
  field: string,
  strValue: string,
  numValue: number,
  boolValue: boolean,
): { ok: true; next: CachedAppearanceState } | { ok: false; error: string } {
  const next = { ...base };
  switch (field) {
    case "theme":
      if (!VALID_THEMES.has(strValue)) {
        return { ok: false, error: "テーマの指定が正しくありません。" };
      }
      next.theme = strValue;
      return { ok: true, next };
    case "mapStyle":
      if (!MAP_STYLE_RE.test(strValue)) {
        return { ok: false, error: "マップスタイルの指定が正しくありません。" };
      }
      next.mapStyle = strValue;
      return { ok: true, next };
    case "accentColor": {
      const normalized = strValue.trim();
      if (!HEX_COLOR_RE.test(normalized)) {
        return { ok: false, error: "アクセントカラーは #rrggbb 形式で入力してください。" };
      }
      next.accentColor = normalized.toLowerCase();
      return { ok: true, next };
    }
    case "distanceUnit":
      if (!VALID_UNITS.has(strValue)) {
        return { ok: false, error: "距離の単位は km または mi を指定してください。" };
      }
      next.distanceUnit = strValue;
      return { ok: true, next };
    case "dopamineLevel": {
      const level = Math.trunc(numValue);
      if (!Number.isFinite(level) || level < 0 || level > 5) {
        return { ok: false, error: "ドパガキ度は 0 〜 5 の範囲で指定してください。" };
      }
      next.dopamineLevel = level;
      return { ok: true, next };
    }
    case "sounds":
    case "haptics":
    case "autoplay":
      next[field] = Boolean(boolValue);
      return { ok: true, next };
    default:
      return { ok: false, error: `不明な見た目設定項目です: ${field}` };
  }
}

export async function settingsLoadAll(args: [number], store: Store): Promise<SettingsAllData> {
  const [authGen] = args;
  if (authGen <= 0) return emptySettingsAll("");

  const ctx = activeAuthContext(store);
  if (!ctx) return emptySettingsAll("ログインしていません。");

  ensureContextCache(ctx);

  const [meResult, settingsResult, prefsResult] = await Promise.allSettled([
    callAuthedUnary(store, AccountService.method.getMe, {}),
    callAuthedUnary(store, AccountService.method.getSettings, {}),
    callAuthedUnary(store, PreferencesService.method.getPreferences, {}),
  ]);

  if (meResult.status === "rejected" && isBakeError(meResult.reason)) {
    throw meResult.reason;
  }
  if (settingsResult.status === "rejected" && isBakeError(settingsResult.reason)) {
    throw settingsResult.reason;
  }
  if (prefsResult.status === "rejected" && isBakeError(prefsResult.reason)) {
    throw prefsResult.reason;
  }

  const me = meResult.status === "fulfilled" ? meResult.value.me : undefined;
  const settings =
    settingsResult.status === "fulfilled" ? settingsResult.value.settings : undefined;
  const prefs = prefsResult.status === "fulfilled" ? prefsResult.value.preferences : undefined;

  if (settingsResult.status === "rejected") {
    return buildSettingsAll(
      ctx,
      me,
      undefined,
      prefs,
      toSettingsErrorMessage(settingsResult.reason),
    );
  }

  if (meResult.status === "rejected" && !isOptionalNotFound(meResult.reason)) {
    return buildSettingsAll(
      ctx,
      undefined,
      settings,
      prefs,
      toSettingsErrorMessage(meResult.reason),
    );
  }

  if (prefsResult.status === "rejected" && !isOptionalNotFound(prefsResult.reason)) {
    return buildSettingsAll(
      ctx,
      me,
      settings,
      undefined,
      toSettingsErrorMessage(prefsResult.reason),
    );
  }

  return buildSettingsAll(ctx, me, settings, prefs, "");
}

export async function settingsUpdatePrivacy(
  args: [string, number, boolean, boolean],
  store: Store,
): Promise<ReplyShape> {
  const [field, numValue, boolValue, argIsMinor] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, error: "ログインしていません。" };
  }

  return enqueueSettingsTask(async () => {
    if (!isSameActiveContext(store, ctx)) {
      return { ok: false, error: "アカウントが切り替わりました。" };
    }
    ensureContextCache(ctx);
    const minor = Boolean(argIsMinor) || cachedMinor;

    let base = cachedPrivacy;
    if (!base) {
      try {
        const current = await callAuthedUnary(store, AccountService.method.getSettings, {});
        base = normalizePrivacy(current.settings?.privacy, minor);
        if (!cachedAppearance) {
          cachedAppearance = normalizeAppearance(current.settings?.appearance);
        }
      } catch (error) {
        if (isBakeError(error)) throw error;
        if (!isOptionalNotFound(error)) {
          return settingsErrReply(error);
        }
        base = defaultPrivacyState(minor);
      }
    }

    const patched = applyPrivacyFieldPatch(base, field, numValue, boolValue);
    if (!patched.ok) {
      return { ok: false, error: patched.error };
    }

    const minorError = validateMinorPrivacyRules(patched.next, field, minor);
    if (minorError) {
      return { ok: false, error: minorError };
    }

    try {
      const res = await callAuthedUnary(store, AccountService.method.updateSettings, {
        privacy: toPrivacyProtoInit(patched.next),
      });
      if (isSameActiveContext(store, ctx)) {
        cachedMinor = minor;
        cachedPrivacy = res.settings?.privacy
          ? normalizePrivacy(res.settings.privacy, minor)
          : patched.next;
        if (res.settings?.appearance) {
          cachedAppearance = normalizeAppearance(res.settings.appearance);
        }
      }
      return okReply();
    } catch (error) {
      return settingsErrReply(error);
    }
  });
}

export async function settingsUpdateAppearance(
  args: [string, string, number, boolean],
  store: Store,
): Promise<ReplyShape> {
  const [field, strValue, numValue, boolValue] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, error: "ログインしていません。" };
  }

  return enqueueSettingsTask(async () => {
    if (!isSameActiveContext(store, ctx)) {
      return { ok: false, error: "アカウントが切り替わりました。" };
    }
    ensureContextCache(ctx);

    let base = cachedAppearance;
    if (!base) {
      try {
        const current = await callAuthedUnary(store, AccountService.method.getSettings, {});
        base = normalizeAppearance(current.settings?.appearance);
        if (!cachedPrivacy) {
          cachedPrivacy = normalizePrivacy(current.settings?.privacy, cachedMinor);
        }
      } catch (error) {
        if (isBakeError(error)) throw error;
        if (!isOptionalNotFound(error)) {
          return settingsErrReply(error);
        }
        base = defaultAppearanceState();
      }
    }

    const patched = applyAppearanceFieldPatch(base, field, strValue, numValue, boolValue);
    if (!patched.ok) {
      return { ok: false, error: patched.error };
    }

    try {
      const res = await callAuthedUnary(store, AccountService.method.updateSettings, {
        appearance: toAppearanceProtoInit(patched.next),
      });
      if (isSameActiveContext(store, ctx)) {
        cachedAppearance = res.settings?.appearance
          ? normalizeAppearance(res.settings.appearance)
          : patched.next;
        if (res.settings?.privacy) {
          cachedPrivacy = normalizePrivacy(res.settings.privacy, cachedMinor);
        }
      }
      return okReply();
    } catch (error) {
      return settingsErrReply(error);
    }
  });
}

export async function settingsUpdateNotifications(
  args: [string, string, boolean, number, number, number],
  store: Store,
): Promise<ReplyShape> {
  const [kind, category, flag, startMinute, endMinute, pushPreview] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, error: "ログインしていません。" };
  }

  return enqueueSettingsTask(async () => {
    if (!isSameActiveContext(store, ctx)) {
      return { ok: false, error: "アカウントが切り替わりました。" };
    }
    ensureContextCache(ctx);

    try {
      switch (kind) {
        case "category_inbox": {
          const catId = category.trim();
          if (!catId) return { ok: false, error: "通知カテゴリが指定されていません。" };
          const known = cachedNotifyCategories?.find((c) => c.category === catId);
          if (!flag && (known?.inboxLocked || catId === "system")) {
            return {
              ok: false,
              error: SETTINGS_ERROR_MESSAGES_JA.CATEGORY_LOCKED ?? "この項目はオフにできません。",
            };
          }
          const res = await callAuthedUnary(store, PreferencesService.method.updatePreferences, {
            categories: [{ category: catId, inbox: Boolean(flag) }],
            pushPreview: PushPreview.UNSPECIFIED,
          });
          if (isSameActiveContext(store, ctx) && res.preferences) {
            cachedNotifyCategories = normalizeNotifyCategories(res.preferences);
          }
          return okReply();
        }
        case "category_push": {
          const catId = category.trim();
          if (!catId) return { ok: false, error: "通知カテゴリが指定されていません。" };
          const res = await callAuthedUnary(store, PreferencesService.method.updatePreferences, {
            categories: [{ category: catId, push: Boolean(flag) }],
            pushPreview: PushPreview.UNSPECIFIED,
          });
          if (isSameActiveContext(store, ctx) && res.preferences) {
            cachedNotifyCategories = normalizeNotifyCategories(res.preferences);
          }
          return okReply();
        }
        case "quiet_hours": {
          const start = Math.trunc(startMinute);
          const end = Math.trunc(endMinute);
          if (start < 0 || start > 1439 || end < 0 || end > 1439) {
            return { ok: false, error: "おやすみ時間は 0:00 〜 23:59 の範囲で指定してください。" };
          }
          const res = await callAuthedUnary(store, PreferencesService.method.updatePreferences, {
            categories: [],
            quietHours: {
              enabled: Boolean(flag),
              startMinute: start,
              endMinute: end,
            },
            pushPreview: PushPreview.UNSPECIFIED,
          });
          if (isSameActiveContext(store, ctx) && res.preferences) {
            cachedNotifyCategories = normalizeNotifyCategories(res.preferences);
          }
          return okReply();
        }
        case "push_preview": {
          if (
            pushPreview !== PushPreview.FULL &&
            pushPreview !== PushPreview.SENDER_ONLY &&
            pushPreview !== PushPreview.HIDDEN
          ) {
            return { ok: false, error: "通知プレビューの設定値が不正です。" };
          }
          const res = await callAuthedUnary(store, PreferencesService.method.updatePreferences, {
            categories: [],
            pushPreview,
          });
          if (isSameActiveContext(store, ctx) && res.preferences) {
            cachedNotifyCategories = normalizeNotifyCategories(res.preferences);
          }
          return okReply();
        }
        case "pause_push": {
          const durationSeconds = Math.trunc(startMinute);
          if (durationSeconds < 0 || durationSeconds > 30 * 86400) {
            return { ok: false, error: "通知停止期間は30日以内で指定してください。" };
          }
          const res = await callAuthedUnary(store, PreferencesService.method.pausePush, {
            durationSeconds,
          });
          if (isSameActiveContext(store, ctx) && res.preferences) {
            cachedNotifyCategories = normalizeNotifyCategories(res.preferences);
          }
          return okReply();
        }
        case "resume_push": {
          const res = await callAuthedUnary(store, PreferencesService.method.resumePush, {});
          if (isSameActiveContext(store, ctx) && res.preferences) {
            cachedNotifyCategories = normalizeNotifyCategories(res.preferences);
          }
          return okReply();
        }
        default:
          return { ok: false, error: `不明な通知設定操作です: ${kind}` };
      }
    } catch (error) {
      return settingsErrReply(error);
    }
  });
}

export async function settingsChangePassword(
  args: [string, string],
  store: Store,
): Promise<ReplyShape> {
  const [currentPassword, newPassword] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインしていません。" };
  ensureContextCache(ctx);

  if (cachedHasPassword === true && !currentPassword) {
    return { ok: false, error: "現在のパスワードを入力してください。" };
  }
  if (newPassword.length < 8) {
    return { ok: false, error: "新しいパスワードは8文字以上で入力してください。" };
  }

  try {
    await callAuthedUnary(store, AccountService.method.changePassword, {
      currentPassword,
      newPassword,
    });
    if (isSameActiveContext(store, ctx)) {
      cachedHasPassword = true;
    }
    return okReply();
  } catch (error) {
    return settingsErrReply(error);
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function settingsChangeEmail(
  args: [string, string],
  store: Store,
): Promise<ReplyShape> {
  const [rawEmail, currentPassword] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインしていません。" };
  ensureContextCache(ctx);

  const newEmail = rawEmail.trim();
  if (!EMAIL_RE.test(newEmail)) {
    return { ok: false, error: "有効なメールアドレスを入力してください。" };
  }
  if (cachedHasPassword === true && !currentPassword) {
    return { ok: false, error: "現在のパスワードを入力してください。" };
  }

  try {
    await callAuthedUnary(store, AccountService.method.changeEmail, {
      newEmail,
      currentPassword,
    });
    return okReply();
  } catch (error) {
    return settingsErrReply(error);
  }
}

export async function settingsLoadSecurity(
  args: [number],
  store: Store,
): Promise<SettingsSecurityData> {
  const [authGen] = args;
  if (authGen <= 0) return emptySecurityData("");

  const ctx = activeAuthContext(store);
  if (!ctx) return emptySecurityData("ログインしていません。");
  ensureContextCache(ctx);

  const [meRes, sessionsRes, passkeysRes, eventsRes] = await Promise.allSettled([
    callAuthedUnary(store, AccountService.method.getMe, {}),
    callAuthedUnary(store, AccountService.method.listSessions, {}),
    callAuthedUnary(store, AccountService.method.listPasskeys, {}),
    callAuthedUnary(store, AccountService.method.listSecurityEvents, {
      page: { limit: 20, cursor: "" },
    }),
  ]);

  for (const r of [meRes, sessionsRes, passkeysRes, eventsRes]) {
    if (r.status === "rejected" && isBakeError(r.reason)) {
      throw r.reason;
    }
  }

  const me = meRes.status === "fulfilled" ? meRes.value.me : undefined;
  if (me && isSameActiveContext(store, ctx)) {
    cachedMinor = Boolean(me.minor);
    cachedHasPassword = Boolean(me.hasPassword);
    cachedTotpEnabled = Boolean(me.totpEnabled);
  }

  const sessions: SettingsSecuritySession[] =
    sessionsRes.status === "fulfilled"
      ? [...sessionsRes.value.sessions]
          .sort((a, b) => {
            if (Boolean(a.current) !== Boolean(b.current)) {
              return Number(b.current) - Number(a.current);
            }
            return timestampToEpochMs(b.lastActiveAt) - timestampToEpochMs(a.lastActiveAt);
          })
          .map((s) => {
            const lastMs = timestampToEpochMs(s.lastActiveAt);
            return {
              id: s.id || "",
              deviceName: s.client?.deviceName || "不明なデバイス",
              platformLabel: formatPlatformLabel(s.client?.platform ?? Platform.UNSPECIFIED),
              ip: s.ip || "",
              location: s.location || "",
              lastActiveMs: lastMs,
              lastActiveText: s.current ? "使用中" : formatRelativeDate(lastMs),
              current: Boolean(s.current),
              addedBySwitch: Boolean(s.addedBySwitch),
              parked: Boolean(s.parked),
            };
          })
      : [];

  const passkeys: SettingsSecurityPasskey[] =
    passkeysRes.status === "fulfilled"
      ? passkeysRes.value.passkeys.map((pk) => {
          const createdMs = timestampToEpochMs(pk.createdAt);
          const usedMs = timestampToEpochMs(pk.lastUsedAt);
          return {
            id: pk.id || "",
            name: pk.name || "パスキー",
            createdAtMs: createdMs,
            createdAtText: formatRelativeDate(createdMs),
            lastUsedAtMs: usedMs,
            lastUsedAtText: formatRelativeDate(usedMs),
          };
        })
      : [];

  const events: SettingsSecurityEvent[] =
    eventsRes.status === "fulfilled"
      ? eventsRes.value.events.map((ev) => {
          const createdMs = timestampToEpochMs(ev.createdAt);
          return {
            id: ev.id || "",
            type: ev.type || "",
            typeLabel: formatSecurityEventType(ev.type || ""),
            ip: ev.ip || "",
            deviceName: ev.deviceName || "",
            location: ev.location || "",
            createdAtMs: createdMs,
            createdAtText: formatRelativeDate(createdMs),
          };
        })
      : [];

  let error = "";
  if (sessionsRes.status === "rejected" && !isOptionalNotFound(sessionsRes.reason)) {
    error = toSettingsErrorMessage(sessionsRes.reason);
  } else if (meRes.status === "rejected" && !isOptionalNotFound(meRes.reason)) {
    error = toSettingsErrorMessage(meRes.reason);
  } else if (passkeysRes.status === "rejected" && !isOptionalNotFound(passkeysRes.reason)) {
    error = toSettingsErrorMessage(passkeysRes.reason);
  } else if (eventsRes.status === "rejected" && !isOptionalNotFound(eventsRes.reason)) {
    error = toSettingsErrorMessage(eventsRes.reason);
  }

  return {
    totpEnabled: me ? Boolean(me.totpEnabled) : cachedTotpEnabled,
    hasPassword: me ? Boolean(me.hasPassword) : Boolean(cachedHasPassword),
    passkeyCount: me ? safeInt(me.passkeyCount) : passkeys.length,
    sessions,
    passkeys,
    events,
    error,
  };
}

export async function settingsRevokeSession(args: [string], store: Store): Promise<ReplyShape> {
  const sessionId = args[0].trim();
  if (!sessionId) {
    return { ok: false, error: "ログアウト対象のセッションが指定されていません。" };
  }
  try {
    await callAuthedUnary(store, AccountService.method.revokeSession, { sessionId });
    return okReply();
  } catch (error) {
    return settingsErrReply(error);
  }
}

export async function settingsDeletePasskey(args: [string], store: Store): Promise<ReplyShape> {
  const passkeyId = args[0].trim();
  if (!passkeyId) {
    return { ok: false, error: "削除対象のパスキーが指定されていません。" };
  }
  try {
    await callAuthedUnary(store, AccountService.method.deletePasskey, { passkeyId });
    return okReply();
  } catch (error) {
    return settingsErrReply(error);
  }
}

export async function settingsBeginTotp(_args: [], store: Store): Promise<SettingsBeginTotpReply> {
  try {
    const res = await callAuthedUnary(store, AccountService.method.beginTotpSetup, {});
    return {
      ok: true,
      secret: res.secret || "",
      otpauthUrl: res.otpauthUrl || "",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      secret: "",
      otpauthUrl: "",
      error: toSettingsErrorMessage(error),
    };
  }
}

export async function settingsEnableTotp(
  args: [string, string],
  store: Store,
): Promise<SettingsEnableTotpReply> {
  const [rawCode, currentPassword] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return { ok: false, recoveryCodes: [], error: "ログインしていません。" };
  }
  ensureContextCache(ctx);

  const code = rawCode.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(code)) {
    return { ok: false, recoveryCodes: [], error: "6桁の確認コードを入力してください。" };
  }
  if (cachedHasPassword === true && !currentPassword) {
    return { ok: false, recoveryCodes: [], error: "現在のパスワードを入力してください。" };
  }

  try {
    const res = await callAuthedUnary(store, AccountService.method.enableTotp, {
      code,
      currentPassword,
    });
    if (isSameActiveContext(store, ctx)) {
      cachedTotpEnabled = true;
    }
    return {
      ok: true,
      recoveryCodes: (res.recoveryCodes ?? []).map(String),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      recoveryCodes: [],
      error: toSettingsErrorMessage(error),
    };
  }
}

export async function settingsDisableTotp(args: [string], store: Store): Promise<ReplyShape> {
  const ctx = activeAuthContext(store);
  if (!ctx) return { ok: false, error: "ログインしていません。" };
  ensureContextCache(ctx);

  const code = args[0].trim();
  if (!code) {
    return { ok: false, error: "確認コードまたはリカバリーコードを入力してください。" };
  }

  try {
    await callAuthedUnary(store, AccountService.method.disableTotp, { code });
    if (isSameActiveContext(store, ctx)) {
      cachedTotpEnabled = false;
    }
    return okReply();
  } catch (error) {
    return settingsErrReply(error);
  }
}

export async function settingsRequestDeletion(
  args: [string, string],
  store: Store,
): Promise<SettingsDeletionReply> {
  const [currentPassword, reason] = args;
  const ctx = activeAuthContext(store);
  if (!ctx) {
    return {
      ok: false,
      deletionScheduledAtMs: 0,
      deletionScheduledAtText: "",
      error: "ログインしていません。",
    };
  }
  ensureContextCache(ctx);

  if (cachedHasPassword === true && !currentPassword) {
    return {
      ok: false,
      deletionScheduledAtMs: 0,
      deletionScheduledAtText: "",
      error: "現在のパスワードを入力してください。",
    };
  }

  try {
    const res = await callAuthedUnary(store, AccountService.method.requestAccountDeletion, {
      currentPassword,
      reason: reason.trim(),
    });
    const ms = timestampToEpochMs(res.deletionScheduledAt);
    return {
      ok: true,
      deletionScheduledAtMs: ms,
      deletionScheduledAtText: formatRelativeDate(ms),
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      deletionScheduledAtMs: 0,
      deletionScheduledAtText: "",
      error: toSettingsErrorMessage(error),
    };
  }
}

export async function settingsCancelDeletion(_args: [], store: Store): Promise<ReplyShape> {
  try {
    await callAuthedUnary(store, AccountService.method.cancelAccountDeletion, {});
    return okReply();
  } catch (error) {
    return settingsErrReply(error);
  }
}

export async function settingsRequestExport(_args: [], store: Store): Promise<SettingsExportReply> {
  try {
    const res = await callAuthedUnary(store, AccountService.method.requestDataExport, {});
    return {
      ok: true,
      exportId: res.exportId || "",
      error: "",
    };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return {
      ok: false,
      exportId: "",
      error: toSettingsErrorMessage(error),
    };
  }
}

export const settingsHandlers = {
  settingsLoadAll,
  settingsUpdatePrivacy,
  settingsUpdateAppearance,
  settingsUpdateNotifications,
  settingsChangePassword,
  settingsChangeEmail,
  settingsLoadSecurity,
  settingsRevokeSession,
  settingsDeletePasskey,
  settingsBeginTotp,
  settingsEnableTotp,
  settingsDisableTotp,
  settingsRequestDeletion,
  settingsCancelDeletion,
  settingsRequestExport,
} as const;
