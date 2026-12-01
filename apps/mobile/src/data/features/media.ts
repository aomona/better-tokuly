import type { NativeModule, Storage, Store } from "../../../app.contract.d.ts";
import {
  type Asset,
  AssetKind,
  AssetPurpose,
  AssetStatus,
  MediaService,
} from "../../../gen/tokuly/media/v1/media_pb.ts";
import { isBakeError, RpcError, toUserErrorMessage } from "../errors.ts";
import {
  activeAuthContext,
  callAuthedUnary,
  formatRelativeDate,
  safeInt,
  timestampToEpochMs,
} from "../feature-helpers.ts";
import { registerForget } from "../lifecycle.ts";
import { nativeBridgeStatus, trimNativeVideo } from "../native.ts";
import { uploadAppFile } from "../upload.ts";

const STORE_PREFIX = "tokuly_media_state_v1:";
const MAX_TRACKED_ASSETS = 100;
const MAX_TRACKED_JOBS = 50;
const MAX_TRACKED_CAPTURES = 40;
const MIN_TRIM_DURATION_MS = 1000;

const MIB = 1024 * 1024;
const GIB = 1024 * MIB;

export interface MediaAssetItem {
  id: string;
  ownerId: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  sizeLabel: string;
  purpose: number;
  purposeKey: string;
  purposeLabel: string;
  kind: number;
  kindKey: string;
  kindLabel: string;
  status: number;
  statusKey: string;
  statusLabel: string;
  progress: number;
  errorCode: string;
  errorMessage: string;
  url: string;
  previewUrl: string;
  durationSeconds: number;
  durationLabel: string;
  width: number;
  height: number;
  maxDurationSeconds: number;
  createdAtMs: number;
  createdAtLabel: string;
  moderationLabel: string;
  canDelete: boolean;
}

export interface MediaQuotaSummary {
  usedBytes: number;
  usedLabel: string;
  dailyQuotaBytes: number;
  dailyQuotaLabel: string;
  unusedBytes: number;
  unusedLabel: string;
  unusedQuotaBytes: number;
  unusedQuotaLabel: string;
  remainingBytes: number;
  remainingLabel: string;
  usagePercent: number;
  assetCount: number;
  readyCount: number;
  processingCount: number;
  failedCount: number;
}

export interface MediaLimitsSummary {
  isMinor: boolean;
  requiresModeration: boolean;
  stripLocationMetadata: boolean;
  maxImageBytes: number;
  maxImageLabel: string;
  maxVideoBytes: number;
  maxVideoLabel: string;
  maxAudioBytes: number;
  maxAudioLabel: string;
  maxFileBytes: number;
  maxFileLabel: string;
  maxStorySeconds: number;
  maxShortSeconds: number;
  maxVideoSeconds: number;
  maxAudioSeconds: number;
  supportedImageTypes: string;
  supportedVideoTypes: string;
  supportedAudioTypes: string;
  moderationNote: string;
}

export interface MediaLibraryResult {
  filterKind: string;
  assets: MediaAssetItem[];
  quota: MediaQuotaSummary;
  limits: MediaLimitsSummary;
  bridgePhase: string;
  bridgeReady: boolean;
  error: string;
}

export interface MediaAssetLookupResult {
  ok: boolean;
  found: boolean;
  asset: MediaAssetItem;
  error: string;
}

export interface MediaUploadJobItem {
  jobId: string;
  assetId: string;
  uploadId: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  sizeLabel: string;
  appFilePath: string;
  purposeKey: string;
  purposeLabel: string;
  stage: string;
  stageLabel: string;
  putUrl: string;
  partCount: number;
  partSizeBytes: number;
  completedParts: number;
  maxDurationSeconds: number;
  expiresAtLabel: string;
  updatedAtMs: number;
  updatedAtLabel: string;
  error: string;
}

export interface MediaUploadQueueResult {
  jobs: MediaUploadJobItem[];
  activeCount: number;
  completedCount: number;
  failedCount: number;
  limits: MediaLimitsSummary;
  error: string;
}

export interface MediaUploadActionResult {
  ok: boolean;
  jobId: string;
  assetId: string;
  uploadId: string;
  stage: string;
  stageLabel: string;
  putUrl: string;
  partCount: number;
  partSizeBytes: number;
  completedParts: number;
  maxDurationSeconds: number;
  assetStatus: string;
  assetUrl: string;
  error: string;
}

export interface MediaDeleteResult {
  ok: boolean;
  assetId: string;
  message: string;
  error: string;
}

export interface MediaCaptureItem {
  captureId: string;
  mode: string;
  modeLabel: string;
  quality: string;
  qualityLabel: string;
  purposeKey: string;
  purposeLabel: string;
  fileName: string;
  contentType: string;
  estimatedBytes: number;
  estimatedSizeLabel: string;
  durationSeconds: number;
  altText: string;
  caption: string;
  appFilePath: string;
  exifStripped: boolean;
  moderationPending: boolean;
  status: string;
  assetId: string;
  capturedAtLabel: string;
}

export interface MediaCaptureStateResult {
  captures: MediaCaptureItem[];
  limits: MediaLimitsSummary;
  cameraBridgePhase: string;
  cameraBridgeReady: boolean;
  error: string;
}

export interface MediaCaptureSubmitResult {
  ok: boolean;
  captureId: string;
  assetId: string;
  uploadId: string;
  stage: string;
  exifStripped: boolean;
  moderationPending: boolean;
  message: string;
  error: string;
}

export interface MediaTrimSpecResult {
  ok: boolean;
  valid: boolean;
  assetId: string;
  purposeKey: string;
  purposeLabel: string;
  startMs: number;
  endMs: number;
  sourceDurationMs: number;
  trimmedDurationMs: number;
  trimmedDurationLabel: string;
  maxAllowedMs: number;
  maxAllowedLabel: string;
  withinLimit: boolean;
  bridgeModuleName: string;
  bridgePhase: string;
  bridgeReady: boolean;
  bridgeStatusLabel: string;
  canExecuteOnDevice: boolean;
  validationMessage: string;
  error: string;
}

export interface MediaLinkPreviewResult {
  ok: boolean;
  found: boolean;
  url: string;
  title: string;
  description: string;
  siteName: string;
  imageUrl: string;
  embedProvider: string;
  embedId: string;
  error: string;
}

export interface MediaRuntimeSnapshot {
  accountKey: string;
  trackedAssetIds: string[];
  jobIds: string[];
  captureIds: string[];
  learnedStorySeconds: number;
  learnedShortSeconds: number;
  learnedVideoSeconds: number;
}

interface PersistedMediaState {
  assets: MediaAssetItem[];
  jobs: MediaUploadJobItem[];
  captures: MediaCaptureItem[];
  learnedStorySeconds: number;
  learnedShortSeconds: number;
  learnedVideoSeconds: number;
  seq: number;
}

const runtimeState = {
  accountKey: "",
  assets: new Map<string, MediaAssetItem>(),
  jobs: new Map<string, MediaUploadJobItem>(),
  captures: new Map<string, MediaCaptureItem>(),
  learnedStorySeconds: 60,
  learnedShortSeconds: 180,
  learnedVideoSeconds: 10800,
  seq: 1,
};

function resetMediaRuntimeState(): void {
  runtimeState.accountKey = "";
  runtimeState.assets.clear();
  runtimeState.jobs.clear();
  runtimeState.captures.clear();
  runtimeState.learnedStorySeconds = 60;
  runtimeState.learnedShortSeconds = 180;
  runtimeState.learnedVideoSeconds = 10800;
  runtimeState.seq = 1;
}

registerForget("media", () => {
  resetMediaRuntimeState();
});

export function getMediaRuntimeSnapshotForTests(): MediaRuntimeSnapshot {
  return {
    accountKey: runtimeState.accountKey,
    trackedAssetIds: [...runtimeState.assets.keys()],
    jobIds: [...runtimeState.jobs.keys()],
    captureIds: [...runtimeState.captures.keys()],
    learnedStorySeconds: runtimeState.learnedStorySeconds,
    learnedShortSeconds: runtimeState.learnedShortSeconds,
    learnedVideoSeconds: runtimeState.learnedVideoSeconds,
  };
}

function hydrateFromStore(store: Store, accountKey: string): void {
  if (!accountKey) return;
  const raw = store.get(`${STORE_PREFIX}${accountKey}`);
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedMediaState> | null;
    if (!parsed || typeof parsed !== "object") return;
    if (Array.isArray(parsed.assets)) {
      for (const a of parsed.assets.slice(0, MAX_TRACKED_ASSETS)) {
        if (a && typeof a.id === "string" && a.id) {
          runtimeState.assets.set(a.id, a);
        }
      }
    }
    if (Array.isArray(parsed.jobs)) {
      for (const j of parsed.jobs.slice(0, MAX_TRACKED_JOBS)) {
        if (j && typeof j.jobId === "string" && j.jobId) {
          runtimeState.jobs.set(j.jobId, j);
        }
      }
    }
    if (Array.isArray(parsed.captures)) {
      for (const c of parsed.captures.slice(0, MAX_TRACKED_CAPTURES)) {
        if (c && typeof c.captureId === "string" && c.captureId) {
          runtimeState.captures.set(c.captureId, c);
        }
      }
    }
    if (typeof parsed.learnedStorySeconds === "number" && parsed.learnedStorySeconds > 0) {
      runtimeState.learnedStorySeconds = parsed.learnedStorySeconds;
    }
    if (typeof parsed.learnedShortSeconds === "number" && parsed.learnedShortSeconds > 0) {
      runtimeState.learnedShortSeconds = parsed.learnedShortSeconds;
    }
    if (typeof parsed.learnedVideoSeconds === "number" && parsed.learnedVideoSeconds > 0) {
      runtimeState.learnedVideoSeconds = parsed.learnedVideoSeconds;
    }
    if (typeof parsed.seq === "number" && parsed.seq > 0) {
      runtimeState.seq = parsed.seq;
    }
  } catch {
    // Ignore corrupt locally cached state.
  }
}

function persistToStore(store: Store, accountKey: string): void {
  if (!accountKey) return;
  const payload: PersistedMediaState = {
    assets: [...runtimeState.assets.values()].slice(0, MAX_TRACKED_ASSETS),
    jobs: [...runtimeState.jobs.values()].slice(0, MAX_TRACKED_JOBS),
    captures: [...runtimeState.captures.values()].slice(0, MAX_TRACKED_CAPTURES),
    learnedStorySeconds: runtimeState.learnedStorySeconds,
    learnedShortSeconds: runtimeState.learnedShortSeconds,
    learnedVideoSeconds: runtimeState.learnedVideoSeconds,
    seq: runtimeState.seq,
  };
  store.set(`${STORE_PREFIX}${accountKey}`, JSON.stringify(payload));
}

function syncRuntimeAccount(store: Store): {
  accountKey: string;
  serverUrl: string;
  accountId: string;
} {
  const ctx = activeAuthContext(store);
  const nextKey = ctx ? `${ctx.serverUrl}::${ctx.accountId}` : "";
  if (runtimeState.accountKey !== nextKey) {
    resetMediaRuntimeState();
    runtimeState.accountKey = nextKey;
    hydrateFromStore(store, nextKey);
  }
  return {
    accountKey: nextKey,
    serverUrl: ctx?.serverUrl ?? "",
    accountId: ctx?.accountId ?? "",
  };
}

function nextId(prefix: string): string {
  const id = `${prefix}_${runtimeState.seq}`;
  runtimeState.seq += 1;
  return id;
}

const MEDIA_ERROR_MESSAGES_JA: Record<string, string> = {
  PURPOSE_INVALID: "指定されたアップロード用途が正しくありません。",
  PURPOSE_NOT_ALLOWED: "このアップロード用途はクライアントから使用できません。",
  FILE_EMPTY: "空のファイル（0バイト）はアップロードできません。",
  FILE_TOO_LARGE: "ファイルサイズが上限を超えています。",
  UNSUPPORTED_CONTENT_TYPE: "このファイル形式（MIMEタイプ）には対応していません。",
  UNSUPPORTED_CONTENT: "ファイルの内容が指定された用途または形式に対応していません。",
  SHA256_INVALID: "SHA-256ハッシュの形式が正しくありません（64桁の16進数）。",
  TOO_MANY_UPLOADS: "未完了のアップロードが多すぎます。完了または中止してからお試しください。",
  UNUSED_QUOTA_EXCEEDED:
    "未添付ファイルの保存容量上限に達しています。不要なアセットを削除してください。",
  DAILY_UPLOAD_LIMIT_EXCEEDED: "24時間あたりのアップロード容量上限に達しました。",
  DAILY_TRANSCODE_LIMIT_EXCEEDED: "24時間あたりの動画変換時間の上限に達しました。",
  UPLOAD_NOT_FOUND: "アップロードセッションが見つかりません。最初からやり直してください。",
  UPLOAD_NOT_ACTIVE: "このアップロードセッションはすでに完了または終了しています。",
  UPLOAD_NOT_MULTIPART: "このアップロードは分割（マルチパート）形式ではありません。",
  PART_NUMBER_INVALID: "パート番号の指定が正しくありません。",
  TOO_MANY_PARTS: "一度に指定できるパート数の上限を超えています。",
  UPLOAD_INCOMPLETE: "アップロードが完了していません。すべてのバイトを送信してください。",
  PART_ETAG_MISMATCH: "分割パートの整合性確認（ETag）に失敗しました。",
  SIZE_MISMATCH: "送信されたファイルサイズが宣言値と一致しません。",
  CHECKSUM_MISMATCH: "ファイルのチェックサム（SHA-256）が一致しませんでした。",
  ASSET_NOT_FOUND: "指定されたメディアアセットが見つかりませんでした。",
  ASSET_IN_USE: "このメディアは投稿やプロフィール等で使用中のため削除できません。",
  TOO_MANY_ASSETS: "一度に取得できるアセット数（100件）を超えています。",
  URL_INVALID: "URLの形式が正しくありません。",
  CORRUPT_MEDIA: "メディアファイルが破損しているため処理できませんでした。",
  NOT_A_VIDEO: "動画ファイルとして認識できませんでした。",
  NO_AUDIO: "音声トラックが含まれていないため処理できませんでした。",
  IMAGE_TOO_LARGE: "画像サイズが上限を超えています。",
  ANIMATION_TOO_LARGE: "アニメーションのサイズまたは長さが上限を超えています。",
  VIDEO_TOO_LARGE: "動画サイズが上限を超えています。",
  MEDIA_TOO_LONG: "メディアの再生時間が上限を超えています。",
  PROCESSING_FAILED: "サーバーでのメディア処理に失敗しました。しばらくしてからお試しください。",
  RATE_LIMITED: "リクエストが多すぎます。しばらく待ってからやり直してください。",
};

function mediaErrorMessage(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = MEDIA_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function assetFailureMessage(code: string, maxDurationSeconds: number): string {
  const clean = code.trim();
  if (clean === "MEDIA_TOO_LONG" && maxDurationSeconds > 0) {
    return `再生時間が上限（${formatDuration(maxDurationSeconds)}）を超えています。トリムしてからお試しください。`;
  }
  return MEDIA_ERROR_MESSAGES_JA[clean] || clean || "メディアの処理に失敗しました。";
}

function resolveMediaUrl(serverUrl: string, raw?: string | null): string {
  const value = (raw ?? "").trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  const base = serverUrl.replace(/\/+$/, "");
  if (!base) return value;
  return value.startsWith("/") ? `${base}${value}` : `${base}/${value}`;
}

function isSameOriginUrl(serverUrl: string, targetUrl: string): boolean {
  try {
    const a = new URL(serverUrl);
    const b = new URL(targetUrl, a);
    return a.origin === b.origin;
  } catch {
    return false;
  }
}

export function formatBytesLabel(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes >= GIB) return `${(bytes / GIB).toFixed(2)} GB`;
  if (bytes >= MIB) return `${(bytes / MIB).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${Math.floor(bytes)} B`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const whole = Math.floor(seconds);
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = whole % 60;
  const mm = h > 0 && m < 10 ? `0${m}` : String(m);
  const ss = s < 10 ? `0${s}` : String(s);
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

const PURPOSE_META: Record<
  string,
  { enumVal: AssetPurpose; label: string; category: "image" | "video" | "audio" | "file" }
> = {
  avatar: { enumVal: AssetPurpose.AVATAR, label: "プロフィール画像", category: "image" },
  avatar_video: {
    enumVal: AssetPurpose.AVATAR_VIDEO,
    label: "プロフィール動画",
    category: "video",
  },
  banner: { enumVal: AssetPurpose.BANNER, label: "ヘッダー画像", category: "image" },
  chat_image: { enumVal: AssetPurpose.CHAT_IMAGE, label: "チャット画像", category: "image" },
  chat_video: { enumVal: AssetPurpose.CHAT_VIDEO, label: "チャット動画", category: "video" },
  chat_audio: { enumVal: AssetPurpose.CHAT_AUDIO, label: "ボイスメッセージ", category: "audio" },
  chat_file: { enumVal: AssetPurpose.CHAT_FILE, label: "チャットファイル", category: "file" },
  note_image: { enumVal: AssetPurpose.NOTE_IMAGE, label: "ノート画像", category: "image" },
  note_video: { enumVal: AssetPurpose.NOTE_VIDEO, label: "ノート動画", category: "video" },
  story: { enumVal: AssetPurpose.STORY, label: "ストーリー", category: "video" },
  stamp: { enumVal: AssetPurpose.STAMP, label: "スタンプ", category: "image" },
  video: { enumVal: AssetPurpose.VIDEO, label: "動画", category: "video" },
  short: { enumVal: AssetPurpose.SHORT, label: "ショート動画", category: "video" },
  thumbnail: { enumVal: AssetPurpose.THUMBNAIL, label: "サムネイル", category: "image" },
  subtitle: { enumVal: AssetPurpose.SUBTITLE, label: "字幕ファイル", category: "file" },
  place_photo: { enumVal: AssetPurpose.PLACE_PHOTO, label: "場所写真", category: "image" },
  day_memo: { enumVal: AssetPurpose.DAY_MEMO, label: "日記メモ写真", category: "image" },
  channel_icon: {
    enumVal: AssetPurpose.CHANNEL_ICON,
    label: "チャンネルアイコン",
    category: "image",
  },
  channel_banner: {
    enumVal: AssetPurpose.CHANNEL_BANNER,
    label: "チャンネルバナー",
    category: "image",
  },
  live_archive: {
    enumVal: AssetPurpose.LIVE_ARCHIVE,
    label: "ライブアーカイブ",
    category: "video",
  },
  comment_image: { enumVal: AssetPurpose.COMMENT_IMAGE, label: "コメント画像", category: "image" },
  custom_emoji: { enumVal: AssetPurpose.CUSTOM_EMOJI, label: "カスタム絵文字", category: "image" },
  community_icon: {
    enumVal: AssetPurpose.COMMUNITY_ICON,
    label: "コミュニティアイコン",
    category: "image",
  },
  community_banner: {
    enumVal: AssetPurpose.COMMUNITY_BANNER,
    label: "コミュニティバナー",
    category: "image",
  },
  moment: { enumVal: AssetPurpose.MOMENT, label: "モーメント", category: "image" },
  realmoji: { enumVal: AssetPurpose.REALMOJI, label: "RealMoji", category: "image" },
  location_import: {
    enumVal: AssetPurpose.LOCATION_IMPORT,
    label: "位置履歴インポート",
    category: "file",
  },
};

function purposeEnumToKey(purpose: AssetPurpose): string {
  for (const [k, meta] of Object.entries(PURPOSE_META)) {
    if (meta.enumVal === purpose) return k;
  }
  return "note_image";
}

function purposeKeyToMeta(raw: string): {
  key: string;
  enumVal: AssetPurpose;
  label: string;
  category: "image" | "video" | "audio" | "file";
} | null {
  const clean = raw.trim().toLowerCase();
  const entry = PURPOSE_META[clean];
  if (!entry) return null;
  return { key: clean, ...entry };
}

function kindToInfo(kind: AssetKind): { key: string; label: string } {
  switch (kind) {
    case AssetKind.IMAGE:
      return { key: "image", label: "画像" };
    case AssetKind.VIDEO:
      return { key: "video", label: "動画" };
    case AssetKind.AUDIO:
      return { key: "audio", label: "音声" };
    case AssetKind.FILE:
      return { key: "file", label: "ファイル" };
    case AssetKind.ANIMATION:
      return { key: "image", label: "アニメーション" };
    default:
      return { key: "file", label: "不明" };
  }
}

function statusToInfo(status: AssetStatus): { key: string; label: string } {
  switch (status) {
    case AssetStatus.UPLOADING:
      return { key: "uploading", label: "アップロード中" };
    case AssetStatus.PROCESSING:
      return { key: "processing", label: "処理中" };
    case AssetStatus.READY:
      return { key: "ready", label: "準備完了" };
    case AssetStatus.FAILED:
      return { key: "failed", label: "失敗" };
    default:
      return { key: "processing", label: "確認中" };
  }
}

function stageLabelOf(stage: string): string {
  switch (stage) {
    case "reserved":
      return "スロット予約済み";
    case "uploading":
      return "転送中";
    case "parts_pending":
      return "分割パート待機";
    case "processing":
      return "サーバー処理中";
    case "ready":
      return "完了";
    case "failed":
      return "失敗";
    case "aborted":
      return "中止済み";
    default:
      return stage;
  }
}

function learnServerDurationLimit(purpose: AssetPurpose, seconds: number): void {
  if (!Number.isFinite(seconds) || seconds <= 0) return;
  if (purpose === AssetPurpose.STORY) {
    runtimeState.learnedStorySeconds = seconds;
  } else if (purpose === AssetPurpose.SHORT) {
    runtimeState.learnedShortSeconds = seconds;
  } else if (purpose === AssetPurpose.VIDEO) {
    runtimeState.learnedVideoSeconds = seconds;
  }
}

export function buildMediaLimitsSummary(isMinor: boolean): MediaLimitsSummary {
  const maxImageBytes = isMinor ? 10 * MIB : 25 * MIB;
  const maxVideoBytes = isMinor ? 100 * MIB : 500 * MIB;
  const maxAudioBytes = isMinor ? 20 * MIB : 50 * MIB;
  const maxFileBytes = isMinor ? 25 * MIB : 100 * MIB;
  const maxStorySeconds = Math.min(runtimeState.learnedStorySeconds, 60);
  const maxShortSeconds = Math.min(runtimeState.learnedShortSeconds, 180);
  const maxVideoSeconds = isMinor
    ? Math.min(runtimeState.learnedVideoSeconds, 1800)
    : runtimeState.learnedVideoSeconds;
  const maxAudioSeconds = isMinor ? 180 : 300;

  return {
    isMinor,
    requiresModeration: isMinor,
    stripLocationMetadata: true,
    maxImageBytes,
    maxImageLabel: formatBytesLabel(maxImageBytes),
    maxVideoBytes,
    maxVideoLabel: formatBytesLabel(maxVideoBytes),
    maxAudioBytes,
    maxAudioLabel: formatBytesLabel(maxAudioBytes),
    maxFileBytes,
    maxFileLabel: formatBytesLabel(maxFileBytes),
    maxStorySeconds,
    maxShortSeconds,
    maxVideoSeconds,
    maxAudioSeconds,
    supportedImageTypes: "JPEG / PNG / WebP / GIF (HEIC・AVIFはJPEG変換後に送信)",
    supportedVideoTypes: "MP4 / MOV / WebM",
    supportedAudioTypes: "AAC / M4A / MP3 / OGG / WAV",
    moderationNote: isMinor
      ? "未成年保護モードが有効です。容量上限が抑えられ、画像のEXIF・GPS位置情報は自動削除され、安全モデレーション確認が適用されます。"
      : "画像のEXIF・GPS位置情報はアップロード処理時に自動削除されます（チャットファイル用途を除く）。",
  };
}

function maxDurationSecondsForPurpose(purposeKey: string, isMinor: boolean): number {
  const limits = buildMediaLimitsSummary(isMinor);
  switch (purposeKey) {
    case "story":
      return limits.maxStorySeconds;
    case "short":
      return limits.maxShortSeconds;
    case "video":
      return limits.maxVideoSeconds;
    case "chat_audio":
      return limits.maxAudioSeconds;
    case "chat_video":
    case "note_video":
      return isMinor ? 300 : 600;
    case "avatar_video":
      return 15;
    default:
      return 0;
  }
}

function inferMediaCategory(
  contentType: string,
  purposeCat: "image" | "video" | "audio" | "file",
): "image" | "video" | "audio" | "file" {
  const mime = contentType.trim().toLowerCase();
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  if (mime === "text/vtt" || mime.startsWith("application/")) return "file";
  return purposeCat;
}

function isSupportedMimeType(contentType: string): boolean {
  const mime = contentType.trim().toLowerCase();
  if (!/^[a-z0-9.+-]+\/[a-z0-9.+-]+$/.test(mime)) return false;
  if (mime === "image/heic" || mime === "image/heif" || mime === "image/avif") {
    return false;
  }
  return (
    mime.startsWith("image/") ||
    mime.startsWith("video/") ||
    mime.startsWith("audio/") ||
    mime === "application/pdf" ||
    mime === "text/vtt" ||
    mime === "application/x-subrip" ||
    mime === "application/zip" ||
    mime === "application/json" ||
    mime === "application/gpx+xml" ||
    mime === "application/octet-stream"
  );
}

function validateUploadInput(options: {
  purposeKey: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  sha256: string;
  appFilePath: string;
  isMinor: boolean;
}):
  | { ok: true; purpose: AssetPurpose; purposeKey: string; purposeLabel: string }
  | { ok: false; error: string } {
  const meta = purposeKeyToMeta(options.purposeKey);
  if (!meta) {
    return { ok: false, error: "指定されたアップロード用途が正しくありません。" };
  }
  if (meta.enumVal === AssetPurpose.LIVE_ARCHIVE) {
    return { ok: false, error: "ライブアーカイブはサーバー専用の用途です。" };
  }
  if (options.isMinor && meta.enumVal === AssetPurpose.LOCATION_IMPORT) {
    return { ok: false, error: "未成年アカウントでは位置履歴インポートを利用できません。" };
  }

  const fileName = options.fileName.trim();
  if (!fileName || fileName.length > 255) {
    return { ok: false, error: "ファイル名を1〜255文字で入力してください。" };
  }

  const contentType = options.contentType.trim().toLowerCase();
  if (!contentType) {
    return { ok: false, error: "MIMEタイプを入力してください（例: image/jpeg, video/mp4）。" };
  }
  if (
    contentType === "image/heic" ||
    contentType === "image/heif" ||
    contentType === "image/avif"
  ) {
    return { ok: false, error: "HEIC / AVIF画像はアップロード前にJPEGへ変換してください。" };
  }
  if (!isSupportedMimeType(contentType)) {
    return { ok: false, error: "対応していないMIMEタイプです。" };
  }

  const size = Math.floor(options.sizeBytes);
  if (!Number.isFinite(size) || size <= 0) {
    return { ok: false, error: "ファイルサイズは1バイト以上の数値を指定してください。" };
  }

  const limits = buildMediaLimitsSummary(options.isMinor);
  const cat = inferMediaCategory(contentType, meta.category);
  const maxBytes =
    cat === "image"
      ? limits.maxImageBytes
      : cat === "video"
        ? limits.maxVideoBytes
        : cat === "audio"
          ? limits.maxAudioBytes
          : limits.maxFileBytes;

  if (size > maxBytes) {
    const scope = options.isMinor ? "未成年保護モードの上限" : "アップロード上限";
    return {
      ok: false,
      error: `ファイルサイズ（${formatBytesLabel(size)}）が${scope}（${formatBytesLabel(maxBytes)}）を超えています。`,
    };
  }

  if (meta.enumVal === AssetPurpose.SUBTITLE && size > MIB) {
    return { ok: false, error: "字幕ファイルは1 MB以下にしてください。" };
  }

  const sha = options.sha256.trim();
  if (sha && !/^[0-9a-f]{64}$/i.test(sha)) {
    return { ok: false, error: "SHA-256は64文字の16進数で入力してください。" };
  }

  const appPath = options.appFilePath.trim();
  if (appPath) {
    if (!appPath.startsWith("app:/") || appPath.includes("..")) {
      return {
        ok: false,
        error: "ローカルファイルパスは app:/ で始まる安全なパスを指定してください。",
      };
    }
  }

  return {
    ok: true,
    purpose: meta.enumVal,
    purposeKey: meta.key,
    purposeLabel: meta.label,
  };
}

function emptyAssetItem(): MediaAssetItem {
  return {
    id: "",
    ownerId: "",
    fileName: "",
    contentType: "",
    sizeBytes: 0,
    sizeLabel: "0 B",
    purpose: 0,
    purposeKey: "note_image",
    purposeLabel: "",
    kind: 0,
    kindKey: "file",
    kindLabel: "不明",
    status: 0,
    statusKey: "processing",
    statusLabel: "確認中",
    progress: 0,
    errorCode: "",
    errorMessage: "",
    url: "",
    previewUrl: "",
    durationSeconds: 0,
    durationLabel: "",
    width: 0,
    height: 0,
    maxDurationSeconds: 0,
    createdAtMs: 0,
    createdAtLabel: "",
    moderationLabel: "",
    canDelete: false,
  };
}

function toMediaAssetItem(asset: Asset, serverUrl: string, isMinor: boolean): MediaAssetItem {
  const purposeKey = purposeEnumToKey(asset.purpose);
  const purposeLabel = PURPOSE_META[purposeKey]?.label ?? "メディア";
  const kindInfo = kindToInfo(asset.kind);
  const statusInfo = statusToInfo(asset.status);
  const sizeBytes = safeInt(asset.sizeBytes);
  const createdAtMs = timestampToEpochMs(asset.createdAt);
  const durationSeconds =
    asset.video && Number.isFinite(asset.video.durationSeconds)
      ? Math.round(asset.video.durationSeconds * 10) / 10
      : 0;
  const width = safeInt(asset.video?.width ?? asset.image?.width);
  const height = safeInt(asset.video?.height ?? asset.image?.height);
  const rawUrl = asset.url || asset.video?.mp4Url || asset.video?.hlsUrl || asset.image?.url || "";
  const rawPreview =
    asset.image?.url || asset.video?.poster?.url || asset.video?.previewUrl || rawUrl;
  const errCode = asset.error ?? "";

  learnServerDurationLimit(asset.purpose, asset.maxDurationSeconds);

  return {
    id: asset.id ?? "",
    ownerId: asset.ownerId ?? "",
    fileName: asset.fileName || asset.id || "無題メディア",
    contentType: asset.contentType ?? "",
    sizeBytes,
    sizeLabel: formatBytesLabel(sizeBytes),
    purpose: Number(asset.purpose ?? 0),
    purposeKey,
    purposeLabel,
    kind: Number(asset.kind ?? 0),
    kindKey: kindInfo.key,
    kindLabel: kindInfo.label,
    status: Number(asset.status ?? 0),
    statusKey: statusInfo.key,
    statusLabel: statusInfo.label,
    progress: safeInt(asset.progress),
    errorCode: errCode,
    errorMessage: errCode ? assetFailureMessage(errCode, asset.maxDurationSeconds) : "",
    url: resolveMediaUrl(serverUrl, rawUrl),
    previewUrl: resolveMediaUrl(serverUrl, rawPreview),
    durationSeconds,
    durationLabel: durationSeconds > 0 ? formatDuration(durationSeconds) : "",
    width,
    height,
    maxDurationSeconds: safeInt(asset.maxDurationSeconds),
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
    moderationLabel: isMinor ? "未成年保護確認対象 · EXIF削除済み" : "EXIF自動削除済み",
    canDelete: Boolean(asset.id),
  };
}

function buildQuotaSummary(assets: MediaAssetItem[], isMinor: boolean): MediaQuotaSummary {
  const dailyQuotaBytes = isMinor ? 500 * MIB : 2 * GIB;
  const unusedQuotaBytes = isMinor ? 150 * MIB : 512 * MIB;

  let usedBytes = 0;
  let unusedBytes = 0;
  let readyCount = 0;
  let processingCount = 0;
  let failedCount = 0;

  for (const a of assets) {
    if (a.status !== AssetStatus.FAILED) {
      usedBytes += Math.max(0, a.sizeBytes);
    }
    if (a.status === AssetStatus.UPLOADING || a.status === AssetStatus.PROCESSING) {
      unusedBytes += Math.max(0, a.sizeBytes);
      processingCount += 1;
    } else if (a.status === AssetStatus.READY) {
      readyCount += 1;
    } else if (a.status === AssetStatus.FAILED) {
      failedCount += 1;
    }
  }

  for (const job of runtimeState.jobs.values()) {
    if (
      (job.stage === "reserved" || job.stage === "uploading" || job.stage === "parts_pending") &&
      !runtimeState.assets.has(job.assetId)
    ) {
      unusedBytes += Math.max(0, job.sizeBytes);
      usedBytes += Math.max(0, job.sizeBytes);
    }
  }

  const remainingBytes = Math.max(0, dailyQuotaBytes - usedBytes);
  const usagePercent =
    dailyQuotaBytes > 0 ? Math.min(100, Math.round((usedBytes / dailyQuotaBytes) * 100)) : 0;

  return {
    usedBytes,
    usedLabel: formatBytesLabel(usedBytes),
    dailyQuotaBytes,
    dailyQuotaLabel: formatBytesLabel(dailyQuotaBytes),
    unusedBytes,
    unusedLabel: formatBytesLabel(unusedBytes),
    unusedQuotaBytes,
    unusedQuotaLabel: formatBytesLabel(unusedQuotaBytes),
    remainingBytes,
    remainingLabel: formatBytesLabel(remainingBytes),
    usagePercent,
    assetCount: assets.length,
    readyCount,
    processingCount,
    failedCount,
  };
}

function emptyLibraryResult(filterKind: string, isMinor: boolean, error = ""): MediaLibraryResult {
  const bridge = nativeBridgeStatus();
  return {
    filterKind,
    assets: [],
    quota: buildQuotaSummary([], isMinor),
    limits: buildMediaLimitsSummary(isMinor),
    bridgePhase: bridge.phase,
    bridgeReady: bridge.customModulesLoaded,
    error,
  };
}

function filterAssets(assets: MediaAssetItem[], filterKind: string): MediaAssetItem[] {
  const clean = filterKind.trim().toLowerCase();
  if (!clean || clean === "all") return assets;
  if (clean === "processing") {
    return assets.filter((a) => a.statusKey === "uploading" || a.statusKey === "processing");
  }
  return assets.filter((a) => a.kindKey === clean);
}

/** Loads tracked media library assets, refreshes metadata via `BatchGetAssets`, and reports quota/limits. */
export async function mediaLoadLibrary(
  args: [string, boolean, number],
  store: Store,
): Promise<MediaLibraryResult> {
  const filterKind = (args[0] ?? "all").trim() || "all";
  const isMinor = Boolean(args[1]);
  const { accountKey, serverUrl } = syncRuntimeAccount(store);
  const bridge = nativeBridgeStatus();

  if (!accountKey) {
    return emptyLibraryResult(filterKind, isMinor, "ログインが必要です。");
  }

  let error = "";
  const trackedIds = [...runtimeState.assets.keys()].slice(0, MAX_TRACKED_ASSETS);
  if (trackedIds.length > 0) {
    try {
      const res = await callAuthedUnary(store, MediaService.method.batchGetAssets, {
        assetIds: trackedIds,
      });
      for (const a of res.assets ?? []) {
        if (!a.id) continue;
        const mapped = toMediaAssetItem(a, serverUrl, isMinor);
        runtimeState.assets.set(a.id, mapped);
      }
      persistToStore(store, accountKey);
    } catch (err) {
      error = mediaErrorMessage(err);
    }
  }

  const allAssets = [...runtimeState.assets.values()].sort((a, b) => b.createdAtMs - a.createdAtMs);
  return {
    filterKind,
    assets: filterAssets(allAssets, filterKind),
    quota: buildQuotaSummary(allAssets, isMinor),
    limits: buildMediaLimitsSummary(isMinor),
    bridgePhase: bridge.phase,
    bridgeReady: bridge.customModulesLoaded,
    error,
  };
}

/** Looks up one asset by ID via `MediaService.GetAsset` and adds/refreshes it in the library. */
export async function mediaLookupAsset(
  args: [string, boolean],
  store: Store,
): Promise<MediaAssetLookupResult> {
  const assetId = (args[0] ?? "").trim();
  const isMinor = Boolean(args[1]);
  const { accountKey, serverUrl } = syncRuntimeAccount(store);

  if (!accountKey) {
    return { ok: false, found: false, asset: emptyAssetItem(), error: "ログインが必要です。" };
  }
  if (!assetId) {
    return {
      ok: false,
      found: false,
      asset: emptyAssetItem(),
      error: "アセットIDを入力してください。",
    };
  }

  try {
    const res = await callAuthedUnary(store, MediaService.method.getAsset, { assetId });
    const foundAsset = res.asset;
    if (!foundAsset?.id) {
      return {
        ok: false,
        found: false,
        asset: emptyAssetItem(),
        error: "指定されたアセットが見つかりませんでした。",
      };
    }
    const item = toMediaAssetItem(foundAsset, serverUrl, isMinor);
    runtimeState.assets.set(item.id, item);
    persistToStore(store, accountKey);
    return { ok: true, found: true, asset: item, error: "" };
  } catch (err) {
    return { ok: false, found: false, asset: emptyAssetItem(), error: mediaErrorMessage(err) };
  }
}

/** Deletes an unused media asset via `MediaService.DeleteAsset` and updates local state. */
export async function mediaDeleteAsset(args: [string], store: Store): Promise<MediaDeleteResult> {
  const assetId = (args[0] ?? "").trim();
  const { accountKey } = syncRuntimeAccount(store);

  if (!accountKey) {
    return { ok: false, assetId, message: "", error: "ログインが必要です。" };
  }
  if (!assetId) {
    return { ok: false, assetId: "", message: "", error: "削除するアセットIDがありません。" };
  }

  try {
    await callAuthedUnary(store, MediaService.method.deleteAsset, { assetId });
    runtimeState.assets.delete(assetId);
    for (const [jid, job] of runtimeState.jobs.entries()) {
      if (job.assetId === assetId) {
        runtimeState.jobs.delete(jid);
      }
    }
    persistToStore(store, accountKey);
    return {
      ok: true,
      assetId,
      message: "メディアアセットを削除しました。",
      error: "",
    };
  } catch (err) {
    return { ok: false, assetId, message: "", error: mediaErrorMessage(err) };
  }
}

function emptyUploadActionResult(error = ""): MediaUploadActionResult {
  return {
    ok: false,
    jobId: "",
    assetId: "",
    uploadId: "",
    stage: "failed",
    stageLabel: stageLabelOf("failed"),
    putUrl: "",
    partCount: 0,
    partSizeBytes: 0,
    completedParts: 0,
    maxDurationSeconds: 0,
    assetStatus: "",
    assetUrl: "",
    error,
  };
}

function saveOrUpdateJob(job: MediaUploadJobItem): void {
  runtimeState.jobs.set(job.jobId, job);
}

function findJobByUploadId(uploadId: string): MediaUploadJobItem | undefined {
  for (const job of runtimeState.jobs.values()) {
    if (job.uploadId === uploadId) return job;
  }
  return undefined;
}

function trackProvisionalAsset(
  store: Store,
  accountKey: string,
  opts: {
    assetId: string;
    fileName: string;
    contentType: string;
    sizeBytes: number;
    purpose: AssetPurpose;
    purposeKey: string;
    purposeLabel: string;
    maxDurationSeconds: number;
    isMinor: boolean;
    nowMs: number;
  },
): void {
  if (!opts.assetId) return;
  const cat = inferMediaCategory(
    opts.contentType,
    PURPOSE_META[opts.purposeKey]?.category ?? "file",
  );
  const kind =
    cat === "image"
      ? AssetKind.IMAGE
      : cat === "video"
        ? AssetKind.VIDEO
        : cat === "audio"
          ? AssetKind.AUDIO
          : AssetKind.FILE;
  const kindInfo = kindToInfo(kind);
  const existing = runtimeState.assets.get(opts.assetId);
  runtimeState.assets.set(opts.assetId, {
    ...(existing ?? emptyAssetItem()),
    id: opts.assetId,
    fileName: opts.fileName,
    contentType: opts.contentType,
    sizeBytes: opts.sizeBytes,
    sizeLabel: formatBytesLabel(opts.sizeBytes),
    purpose: Number(opts.purpose),
    purposeKey: opts.purposeKey,
    purposeLabel: opts.purposeLabel,
    kind: Number(kind),
    kindKey: kindInfo.key,
    kindLabel: kindInfo.label,
    status: existing?.status ?? Number(AssetStatus.UPLOADING),
    statusKey: existing?.statusKey ?? "uploading",
    statusLabel: existing?.statusLabel ?? "アップロード中",
    maxDurationSeconds: opts.maxDurationSeconds,
    createdAtMs: existing?.createdAtMs || opts.nowMs,
    createdAtLabel: formatRelativeDate(existing?.createdAtMs || opts.nowMs),
    moderationLabel: opts.isMinor ? "未成年保護確認対象 · EXIF削除済み" : "EXIF自動削除済み",
    canDelete: true,
  });
  persistToStore(store, accountKey);
}

/** Reserves an upload slot via `MediaService.CreateUpload` and records the queue job. */
export async function mediaCreateUpload(
  args: [string, string, string, number, string, boolean, number],
  store: Store,
): Promise<MediaUploadActionResult> {
  const [rawPurpose, rawFileName, rawContentType, rawSize, rawSha, rawMinor, rawNowMs] = args;
  const isMinor = Boolean(rawMinor);
  const nowMs = Number.isFinite(rawNowMs) && rawNowMs > 0 ? Math.floor(rawNowMs) : 0;
  const { accountKey, serverUrl } = syncRuntimeAccount(store);

  if (!accountKey) {
    return emptyUploadActionResult("ログインが必要です。");
  }

  const validated = validateUploadInput({
    purposeKey: rawPurpose ?? "",
    fileName: rawFileName ?? "",
    contentType: rawContentType ?? "",
    sizeBytes: Number(rawSize ?? 0),
    sha256: rawSha ?? "",
    appFilePath: "",
    isMinor,
  });
  if (!validated.ok) {
    return emptyUploadActionResult(validated.error);
  }

  const fileName = rawFileName.trim();
  const contentType = rawContentType.trim().toLowerCase();
  const sizeBytes = Math.floor(Number(rawSize));
  const sha256 = (rawSha ?? "").trim().toLowerCase();

  try {
    const created = await callAuthedUnary(store, MediaService.method.createUpload, {
      purpose: validated.purpose,
      fileName,
      contentType,
      sizeBytes: BigInt(sizeBytes),
      sha256,
    });
    if (!created.uploadId) {
      return emptyUploadActionResult("サーバーからアップロードセッションIDが返されませんでした。");
    }

    learnServerDurationLimit(validated.purpose, created.maxDurationSeconds);
    const putUrl = resolveMediaUrl(serverUrl, created.putUrl);
    const partCount = safeInt(created.partCount);
    const partSizeBytes = safeInt(created.partSizeBytes);
    const expiresAtLabel = formatRelativeDate(timestampToEpochMs(created.expiresAt));
    const maxDurationSeconds = safeInt(created.maxDurationSeconds);
    const stage = partCount > 0 && !putUrl ? "parts_pending" : "reserved";

    const job: MediaUploadJobItem = {
      jobId: nextId("job"),
      assetId: created.assetId ?? "",
      uploadId: created.uploadId,
      fileName,
      contentType,
      sizeBytes,
      sizeLabel: formatBytesLabel(sizeBytes),
      appFilePath: "",
      purposeKey: validated.purposeKey,
      purposeLabel: validated.purposeLabel,
      stage,
      stageLabel: stageLabelOf(stage),
      putUrl,
      partCount,
      partSizeBytes,
      completedParts: 0,
      maxDurationSeconds,
      expiresAtLabel,
      updatedAtMs: nowMs,
      updatedAtLabel: formatRelativeDate(nowMs),
      error: "",
    };
    saveOrUpdateJob(job);
    trackProvisionalAsset(store, accountKey, {
      assetId: job.assetId,
      fileName,
      contentType,
      sizeBytes,
      purpose: validated.purpose,
      purposeKey: validated.purposeKey,
      purposeLabel: validated.purposeLabel,
      maxDurationSeconds,
      isMinor,
      nowMs,
    });
    persistToStore(store, accountKey);

    return {
      ok: true,
      jobId: job.jobId,
      assetId: job.assetId,
      uploadId: job.uploadId,
      stage: job.stage,
      stageLabel: job.stageLabel,
      putUrl: job.putUrl,
      partCount: job.partCount,
      partSizeBytes: job.partSizeBytes,
      completedParts: 0,
      maxDurationSeconds: job.maxDurationSeconds,
      assetStatus: "uploading",
      assetUrl: "",
      error: "",
    };
  } catch (err) {
    return emptyUploadActionResult(mediaErrorMessage(err));
  }
}

function buildPartRange(partCount: number): number[] {
  const count = Math.min(Math.max(0, Math.floor(partCount)), 100);
  const nums: number[] = [];
  for (let i = 1; i <= count; i += 1) {
    nums.push(i);
  }
  return nums;
}

/**
 * Creates an upload slot via `MediaService.CreateUpload`, streams `app:/` bytes via `uploadAppFile`
 * when `appFilePath` is provided, inspects multipart parts via `GetUploadParts` if multipart, and finalizes via `CompleteUpload`.
 */
export async function mediaExecuteUpload(
  args: [string, string, string, number, string, string, boolean, number],
  store: Store,
): Promise<MediaUploadActionResult> {
  const [rawPurpose, rawFileName, rawContentType, rawSize, rawAppPath, rawSha, rawMinor, rawNowMs] =
    args;
  const isMinor = Boolean(rawMinor);
  const nowMs = Number.isFinite(rawNowMs) && rawNowMs > 0 ? Math.floor(rawNowMs) : 0;
  const appFilePath = (rawAppPath ?? "").trim();
  const { accountKey, serverUrl } = syncRuntimeAccount(store);

  if (!accountKey) {
    return emptyUploadActionResult("ログインが必要です。");
  }

  const validated = validateUploadInput({
    purposeKey: rawPurpose ?? "",
    fileName: rawFileName ?? "",
    contentType: rawContentType ?? "",
    sizeBytes: Number(rawSize ?? 0),
    sha256: rawSha ?? "",
    appFilePath,
    isMinor,
  });
  if (!validated.ok) {
    return emptyUploadActionResult(validated.error);
  }

  const fileName = rawFileName.trim();
  const contentType = rawContentType.trim().toLowerCase();
  const sizeBytes = Math.floor(Number(rawSize));
  const sha256 = (rawSha ?? "").trim().toLowerCase();

  let uploadId = "";
  let assetId = "";
  const jobId = nextId("job");

  try {
    const created = await callAuthedUnary(store, MediaService.method.createUpload, {
      purpose: validated.purpose,
      fileName,
      contentType,
      sizeBytes: BigInt(sizeBytes),
      sha256,
    });
    if (!created.uploadId) {
      return emptyUploadActionResult("サーバーからアップロードセッションが返されませんでした。");
    }

    uploadId = created.uploadId;
    assetId = created.assetId ?? "";
    learnServerDurationLimit(validated.purpose, created.maxDurationSeconds);

    const putUrl = resolveMediaUrl(serverUrl, created.putUrl);
    const partCount = safeInt(created.partCount);
    const partSizeBytes = safeInt(created.partSizeBytes);
    const maxDurationSeconds = safeInt(created.maxDurationSeconds);
    const expiresAtLabel = formatRelativeDate(timestampToEpochMs(created.expiresAt));

    const job: MediaUploadJobItem = {
      jobId,
      assetId,
      uploadId,
      fileName,
      contentType,
      sizeBytes,
      sizeLabel: formatBytesLabel(sizeBytes),
      appFilePath,
      purposeKey: validated.purposeKey,
      purposeLabel: validated.purposeLabel,
      stage: "uploading",
      stageLabel: stageLabelOf("uploading"),
      putUrl,
      partCount,
      partSizeBytes,
      completedParts: 0,
      maxDurationSeconds,
      expiresAtLabel,
      updatedAtMs: nowMs,
      updatedAtLabel: formatRelativeDate(nowMs),
      error: "",
    };
    saveOrUpdateJob(job);
    trackProvisionalAsset(store, accountKey, {
      assetId,
      fileName,
      contentType,
      sizeBytes,
      purpose: validated.purpose,
      purposeKey: validated.purposeKey,
      purposeLabel: validated.purposeLabel,
      maxDurationSeconds,
      isMinor,
      nowMs,
    });

    // Case 1: Single-request presigned PUT + app:/ path
    if (putUrl && appFilePath) {
      const transfer = await uploadAppFile(
        {
          url: putUrl,
          appFilePath,
          contentType,
          method: "PUT",
          useAuth: isSameOriginUrl(serverUrl, putUrl),
        },
        store,
      );
      if (!transfer.ok) {
        try {
          await callAuthedUnary(store, MediaService.method.abortUpload, { uploadId });
        } catch (abortErr) {
          if (isBakeError(abortErr)) throw abortErr;
        }
        job.stage = "failed";
        job.stageLabel = stageLabelOf("failed");
        job.error = transfer.error;
        saveOrUpdateJob(job);
        persistToStore(store, accountKey);
        return {
          ok: false,
          jobId,
          assetId,
          uploadId,
          stage: "failed",
          stageLabel: stageLabelOf("failed"),
          putUrl,
          partCount,
          partSizeBytes,
          completedParts: 0,
          maxDurationSeconds,
          assetStatus: "failed",
          assetUrl: "",
          error: transfer.error,
        };
      }

      const completed = await callAuthedUnary(store, MediaService.method.completeUpload, {
        uploadId,
        parts: [],
      });
      return finalizeCompletedJob(store, accountKey, job, completed.asset, serverUrl, isMinor);
    }

    // Case 2: Multipart upload slot
    if (partCount > 0 && !putUrl) {
      const partsRes = await callAuthedUnary(store, MediaService.method.getUploadParts, {
        uploadId,
        partNumbers: buildPartRange(partCount),
      });
      const completedParts = partsRes.completedPartNumbers.length;

      if (partCount === 1 && appFilePath && partsRes.parts[0]?.putUrl) {
        const partUrl = resolveMediaUrl(serverUrl, partsRes.parts[0].putUrl);
        const transfer = await uploadAppFile(
          {
            url: partUrl,
            appFilePath,
            contentType,
            method: "PUT",
            useAuth: isSameOriginUrl(serverUrl, partUrl),
          },
          store,
        );
        if (!transfer.ok) {
          try {
            await callAuthedUnary(store, MediaService.method.abortUpload, { uploadId });
          } catch (abortErr) {
            if (isBakeError(abortErr)) throw abortErr;
          }
          job.stage = "failed";
          job.stageLabel = stageLabelOf("failed");
          job.error = transfer.error;
          saveOrUpdateJob(job);
          persistToStore(store, accountKey);
          return {
            ok: false,
            jobId,
            assetId,
            uploadId,
            stage: "failed",
            stageLabel: stageLabelOf("failed"),
            putUrl: partUrl,
            partCount,
            partSizeBytes,
            completedParts,
            maxDurationSeconds,
            assetStatus: "failed",
            assetUrl: "",
            error: transfer.error,
          };
        }
        const completed = await callAuthedUnary(store, MediaService.method.completeUpload, {
          uploadId,
          parts: [{ partNumber: 1, etag: "" }],
        });
        job.completedParts = 1;
        return finalizeCompletedJob(store, accountKey, job, completed.asset, serverUrl, isMinor);
      }

      if (completedParts >= partCount) {
        const completed = await callAuthedUnary(store, MediaService.method.completeUpload, {
          uploadId,
          parts: [],
        });
        job.completedParts = completedParts;
        return finalizeCompletedJob(store, accountKey, job, completed.asset, serverUrl, isMinor);
      }

      job.stage = "parts_pending";
      job.stageLabel = stageLabelOf("parts_pending");
      job.completedParts = completedParts;
      saveOrUpdateJob(job);
      persistToStore(store, accountKey);
      return {
        ok: true,
        jobId,
        assetId,
        uploadId,
        stage: "parts_pending",
        stageLabel: stageLabelOf("parts_pending"),
        putUrl: partsRes.parts[0]?.putUrl
          ? resolveMediaUrl(serverUrl, partsRes.parts[0].putUrl)
          : "",
        partCount,
        partSizeBytes,
        completedParts,
        maxDurationSeconds,
        assetStatus: "uploading",
        assetUrl: "",
        error: "",
      };
    }

    // Case 3: Slot reserved without local appFilePath
    if (!appFilePath) {
      job.stage = "reserved";
      job.stageLabel = stageLabelOf("reserved");
      saveOrUpdateJob(job);
      persistToStore(store, accountKey);
      return {
        ok: true,
        jobId,
        assetId,
        uploadId,
        stage: "reserved",
        stageLabel: stageLabelOf("reserved"),
        putUrl,
        partCount,
        partSizeBytes,
        completedParts: 0,
        maxDurationSeconds,
        assetStatus: "uploading",
        assetUrl: "",
        error: "",
      };
    }

    // Case 4: appFilePath was provided, but server returned neither putUrl nor multipart parts
    job.stage = "reserved";
    job.stageLabel = stageLabelOf("reserved");
    job.error = "アップロード先URLがサーバーから返されませんでした。";
    saveOrUpdateJob(job);
    persistToStore(store, accountKey);
    return {
      ok: false,
      jobId,
      assetId,
      uploadId,
      stage: "reserved",
      stageLabel: stageLabelOf("reserved"),
      putUrl: "",
      partCount,
      partSizeBytes,
      completedParts: 0,
      maxDurationSeconds,
      assetStatus: "uploading",
      assetUrl: "",
      error: job.error,
    };
  } catch (err) {
    const msg = mediaErrorMessage(err);
    if (uploadId) {
      const existing = findJobByUploadId(uploadId);
      if (existing) {
        existing.stage = "failed";
        existing.stageLabel = stageLabelOf("failed");
        existing.error = msg;
        saveOrUpdateJob(existing);
        persistToStore(store, accountKey);
      }
    }
    return emptyUploadActionResult(msg);
  }
}

function finalizeCompletedJob(
  store: Store,
  accountKey: string,
  job: MediaUploadJobItem,
  asset: Asset | undefined,
  serverUrl: string,
  isMinor: boolean,
): MediaUploadActionResult {
  if (!asset) {
    job.stage = "processing";
    job.stageLabel = stageLabelOf("processing");
    job.error = "";
    saveOrUpdateJob(job);
    persistToStore(store, accountKey);
    return {
      ok: true,
      jobId: job.jobId,
      assetId: job.assetId,
      uploadId: job.uploadId,
      stage: "processing",
      stageLabel: stageLabelOf("processing"),
      putUrl: job.putUrl,
      partCount: job.partCount,
      partSizeBytes: job.partSizeBytes,
      completedParts: job.completedParts,
      maxDurationSeconds: job.maxDurationSeconds,
      assetStatus: "processing",
      assetUrl: "",
      error: "",
    };
  }

  const item = toMediaAssetItem(asset, serverUrl, isMinor);
  if (item.id) {
    runtimeState.assets.set(item.id, item);
    job.assetId = item.id;
  }
  job.maxDurationSeconds = item.maxDurationSeconds || job.maxDurationSeconds;

  if (asset.status === AssetStatus.FAILED) {
    const reason = assetFailureMessage(asset.error, asset.maxDurationSeconds);
    job.stage = "failed";
    job.stageLabel = stageLabelOf("failed");
    job.error = reason;
    saveOrUpdateJob(job);
    persistToStore(store, accountKey);
    return {
      ok: false,
      jobId: job.jobId,
      assetId: job.assetId,
      uploadId: job.uploadId,
      stage: "failed",
      stageLabel: stageLabelOf("failed"),
      putUrl: job.putUrl,
      partCount: job.partCount,
      partSizeBytes: job.partSizeBytes,
      completedParts: job.completedParts,
      maxDurationSeconds: job.maxDurationSeconds,
      assetStatus: "failed",
      assetUrl: item.url,
      error: reason,
    };
  }

  const nextStage = asset.status === AssetStatus.READY ? "ready" : "processing";
  job.stage = nextStage;
  job.stageLabel = stageLabelOf(nextStage);
  job.error = "";
  saveOrUpdateJob(job);
  persistToStore(store, accountKey);
  return {
    ok: true,
    jobId: job.jobId,
    assetId: job.assetId,
    uploadId: job.uploadId,
    stage: nextStage,
    stageLabel: stageLabelOf(nextStage),
    putUrl: job.putUrl,
    partCount: job.partCount,
    partSizeBytes: job.partSizeBytes,
    completedParts: job.completedParts,
    maxDurationSeconds: job.maxDurationSeconds,
    assetStatus: item.statusKey,
    assetUrl: item.url,
    error: "",
  };
}

/** Completes an existing upload session via `MediaService.CompleteUpload`. */
export async function mediaCompleteUpload(
  args: [string, number],
  store: Store,
): Promise<MediaUploadActionResult> {
  const uploadId = (args[0] ?? "").trim();
  const nowMs = Number.isFinite(args[1]) && args[1] > 0 ? Math.floor(args[1]) : 0;
  const { accountKey, serverUrl } = syncRuntimeAccount(store);

  if (!accountKey) {
    return emptyUploadActionResult("ログインが必要です。");
  }
  if (!uploadId) {
    return emptyUploadActionResult("完了するアップロードIDを入力してください。");
  }

  try {
    const completed = await callAuthedUnary(store, MediaService.method.completeUpload, {
      uploadId,
      parts: [],
    });
    const existing = findJobByUploadId(uploadId);
    const job: MediaUploadJobItem = existing ?? {
      jobId: nextId("job"),
      assetId: completed.asset?.id ?? "",
      uploadId,
      fileName: completed.asset?.fileName || uploadId,
      contentType: completed.asset?.contentType ?? "",
      sizeBytes: safeInt(completed.asset?.sizeBytes),
      sizeLabel: formatBytesLabel(safeInt(completed.asset?.sizeBytes)),
      appFilePath: "",
      purposeKey: completed.asset ? purposeEnumToKey(completed.asset.purpose) : "note_image",
      purposeLabel: completed.asset
        ? (PURPOSE_META[purposeEnumToKey(completed.asset.purpose)]?.label ?? "メディア")
        : "メディア",
      stage: "processing",
      stageLabel: stageLabelOf("processing"),
      putUrl: "",
      partCount: 0,
      partSizeBytes: 0,
      completedParts: 0,
      maxDurationSeconds: safeInt(completed.asset?.maxDurationSeconds),
      expiresAtLabel: "",
      updatedAtMs: nowMs,
      updatedAtLabel: formatRelativeDate(nowMs),
      error: "",
    };
    job.updatedAtMs = nowMs;
    job.updatedAtLabel = formatRelativeDate(nowMs);
    return finalizeCompletedJob(store, accountKey, job, completed.asset, serverUrl, false);
  } catch (err) {
    return emptyUploadActionResult(mediaErrorMessage(err));
  }
}

/** Aborts an unfinished upload session via `MediaService.AbortUpload`. */
export async function mediaAbortUpload(
  args: [string, number],
  store: Store,
): Promise<MediaUploadActionResult> {
  const uploadId = (args[0] ?? "").trim();
  const nowMs = Number.isFinite(args[1]) && args[1] > 0 ? Math.floor(args[1]) : 0;
  const { accountKey } = syncRuntimeAccount(store);

  if (!accountKey) {
    return emptyUploadActionResult("ログインが必要です。");
  }
  if (!uploadId) {
    return emptyUploadActionResult("中止するアップロードIDがありません。");
  }

  try {
    await callAuthedUnary(store, MediaService.method.abortUpload, { uploadId });
    const existing = findJobByUploadId(uploadId);
    if (existing) {
      existing.stage = "aborted";
      existing.stageLabel = stageLabelOf("aborted");
      existing.updatedAtMs = nowMs;
      existing.updatedAtLabel = formatRelativeDate(nowMs);
      existing.error = "";
      saveOrUpdateJob(existing);
      if (existing.assetId) {
        runtimeState.assets.delete(existing.assetId);
      }
      persistToStore(store, accountKey);
    }
    return {
      ok: true,
      jobId: existing?.jobId ?? "",
      assetId: existing?.assetId ?? "",
      uploadId,
      stage: "aborted",
      stageLabel: stageLabelOf("aborted"),
      putUrl: "",
      partCount: existing?.partCount ?? 0,
      partSizeBytes: existing?.partSizeBytes ?? 0,
      completedParts: existing?.completedParts ?? 0,
      maxDurationSeconds: existing?.maxDurationSeconds ?? 0,
      assetStatus: "aborted",
      assetUrl: "",
      error: "",
    };
  } catch (err) {
    return emptyUploadActionResult(mediaErrorMessage(err));
  }
}

/** Loads tracked upload queue jobs and minor/adult limits for the upload screen. */
export async function mediaLoadUploadQueue(
  args: [boolean, number],
  store: Store,
): Promise<MediaUploadQueueResult> {
  const isMinor = Boolean(args[0]);
  const { accountKey } = syncRuntimeAccount(store);
  const limits = buildMediaLimitsSummary(isMinor);

  if (!accountKey) {
    return {
      jobs: [],
      activeCount: 0,
      completedCount: 0,
      failedCount: 0,
      limits,
      error: "ログインが必要です。",
    };
  }

  const jobs = [...runtimeState.jobs.values()].sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  let activeCount = 0;
  let completedCount = 0;
  let failedCount = 0;
  for (const j of jobs) {
    if (
      j.stage === "reserved" ||
      j.stage === "uploading" ||
      j.stage === "parts_pending" ||
      j.stage === "processing"
    ) {
      activeCount += 1;
    } else if (j.stage === "ready") {
      completedCount += 1;
    } else if (j.stage === "failed") {
      failedCount += 1;
    }
  }

  return {
    jobs,
    activeCount,
    completedCount,
    failedCount,
    limits,
    error: "",
  };
}

/** Loads capture drafts/metadata and Phase 3 camera bridge status. */
export async function mediaLoadCaptureState(
  args: [boolean, number],
  store: Store,
): Promise<MediaCaptureStateResult> {
  const isMinor = Boolean(args[0]);
  const { accountKey } = syncRuntimeAccount(store);
  const bridge = nativeBridgeStatus();
  const limits = buildMediaLimitsSummary(isMinor);

  if (!accountKey) {
    return {
      captures: [],
      limits,
      cameraBridgePhase: bridge.phase,
      cameraBridgeReady: bridge.customModulesLoaded,
      error: "ログインが必要です。",
    };
  }

  return {
    captures: [...runtimeState.captures.values()],
    limits,
    cameraBridgePhase: bridge.phase,
    cameraBridgeReady: bridge.customModulesLoaded,
    error: "",
  };
}

function qualityLabelOf(quality: string): string {
  switch (quality) {
    case "high":
      return "高画質";
    case "data_saver":
      return "通信節約";
    default:
      return "標準";
  }
}

/**
 * Validates and registers photo/video capture metadata (EXIF stripping, alt text, minor safety limits),
 * optionally reserving/executing upload via `MediaService` + `uploadAppFile`.
 */
export async function mediaRegisterCapture(
  args: [
    string,
    string,
    string,
    string,
    string,
    number,
    number,
    string,
    string,
    string,
    boolean,
    boolean,
    number,
  ],
  store: Store,
): Promise<MediaCaptureSubmitResult> {
  const [
    rawMode,
    rawQuality,
    rawPurpose,
    rawFileName,
    rawContentType,
    rawSize,
    rawDuration,
    rawCaption,
    rawAltText,
    rawAppPath,
    rawUploadNow,
    rawMinor,
    rawNowMs,
  ] = args;

  const isMinor = Boolean(rawMinor);
  const uploadNow = Boolean(rawUploadNow);
  const nowMs = Number.isFinite(rawNowMs) && rawNowMs > 0 ? Math.floor(rawNowMs) : 0;
  const { accountKey } = syncRuntimeAccount(store);

  const fail = (error: string): MediaCaptureSubmitResult => ({
    ok: false,
    captureId: "",
    assetId: "",
    uploadId: "",
    stage: "failed",
    exifStripped: true,
    moderationPending: isMinor,
    message: "",
    error,
  });

  if (!accountKey) return fail("ログインが必要です。");

  const mode = rawMode.trim().toLowerCase() === "video" ? "video" : "photo";
  const quality =
    rawQuality.trim().toLowerCase() === "high"
      ? "high"
      : rawQuality.trim().toLowerCase() === "data_saver"
        ? "data_saver"
        : "standard";
  const caption = (rawCaption ?? "").trim();
  const altText = (rawAltText ?? "").trim();
  const appFilePath = (rawAppPath ?? "").trim();

  if (caption.length > 500) {
    return fail("キャプションは500文字以内で入力してください。");
  }
  if (altText.length > 300) {
    return fail("代替テキスト（Alt）は300文字以内で入力してください。");
  }

  const defaultPurpose = mode === "video" ? "note_video" : "note_image";
  const purposeKey = (rawPurpose ?? "").trim() || defaultPurpose;
  const defaultFileName = mode === "video" ? "capture.mp4" : "capture.jpg";
  const fileName = (rawFileName ?? "").trim() || defaultFileName;
  const defaultMime = mode === "video" ? "video/mp4" : "image/jpeg";
  const contentType = (rawContentType ?? "").trim().toLowerCase() || defaultMime;
  const sizeBytes = Math.floor(Number(rawSize ?? 0));
  const durationSeconds = mode === "video" ? Math.max(0, Number(rawDuration ?? 0)) : 0;

  if (mode === "video") {
    if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
      return fail("動画モードでは1秒以上の長さを指定してください。");
    }
    const maxSec = maxDurationSecondsForPurpose(purposeKey, isMinor);
    if (maxSec > 0 && durationSeconds > maxSec) {
      return fail(
        `動画の長さ（${formatDuration(durationSeconds)}）が用途の上限（${formatDuration(maxSec)}）を超えています。トリム画面で調整してください。`,
      );
    }
  }

  const validated = validateUploadInput({
    purposeKey,
    fileName,
    contentType,
    sizeBytes,
    sha256: "",
    appFilePath,
    isMinor,
  });
  if (!validated.ok) return fail(validated.error);

  const captureId = nextId("cap");
  const item: MediaCaptureItem = {
    captureId,
    mode,
    modeLabel: mode === "video" ? "動画" : "写真",
    quality,
    qualityLabel: qualityLabelOf(quality),
    purposeKey: validated.purposeKey,
    purposeLabel: validated.purposeLabel,
    fileName,
    contentType,
    estimatedBytes: sizeBytes,
    estimatedSizeLabel: formatBytesLabel(sizeBytes),
    durationSeconds,
    altText,
    caption,
    appFilePath,
    exifStripped: true,
    moderationPending: isMinor,
    status: "staged",
    assetId: "",
    capturedAtLabel: formatRelativeDate(nowMs),
  };

  if (!uploadNow) {
    runtimeState.captures.set(captureId, item);
    persistToStore(store, accountKey);
    return {
      ok: true,
      captureId,
      assetId: "",
      uploadId: "",
      stage: "staged",
      exifStripped: true,
      moderationPending: isMinor,
      message: "撮影メタデータをキューに記録しました。",
      error: "",
    };
  }

  const uploadRes = await mediaExecuteUpload(
    [validated.purposeKey, fileName, contentType, sizeBytes, appFilePath, "", isMinor, nowMs],
    store,
  );
  item.status = uploadRes.ok ? uploadRes.stage : "failed";
  item.assetId = uploadRes.assetId;
  runtimeState.captures.set(captureId, item);
  persistToStore(store, accountKey);

  if (!uploadRes.ok) {
    return {
      ok: false,
      captureId,
      assetId: uploadRes.assetId,
      uploadId: uploadRes.uploadId,
      stage: uploadRes.stage,
      exifStripped: true,
      moderationPending: isMinor,
      message: "",
      error: uploadRes.error,
    };
  }

  return {
    ok: true,
    captureId,
    assetId: uploadRes.assetId,
    uploadId: uploadRes.uploadId,
    stage: uploadRes.stage,
    exifStripped: true,
    moderationPending: isMinor,
    message:
      uploadRes.stage === "reserved"
        ? "アップロードスロットを予約しました。"
        : "撮影メディアのアップロードを実行しました。",
    error: "",
  };
}

/**
 * Validates audio/video trim ranges (`startMs`, `endMs`) against purpose and minor duration limits
 * and reports `tokuly-trim` Phase 3 native bridge readiness via `nativeBridgeStatus()`.
 */
export async function mediaCheckTrimSpec(
  args: [string, string, number, number, number, boolean],
  store: Store,
): Promise<MediaTrimSpecResult> {
  const assetId = (args[0] ?? "").trim();
  const rawPurpose = (args[1] ?? "short").trim().toLowerCase() || "short";
  const startMs = Math.floor(Number(args[2] ?? 0));
  const endMs = Math.floor(Number(args[3] ?? 0));
  let sourceDurationMs = Math.floor(Number(args[4] ?? 0));
  const isMinor = Boolean(args[5]);

  const { accountKey, serverUrl } = syncRuntimeAccount(store);
  const bridge = nativeBridgeStatus();
  const meta = purposeKeyToMeta(rawPurpose) ?? {
    key: "short",
    enumVal: AssetPurpose.SHORT,
    label: "ショート動画",
    category: "video" as const,
  };

  let assetMaxDurationSec = 0;
  let lookupError = "";

  if (accountKey && assetId) {
    const cached = runtimeState.assets.get(assetId);
    if (cached) {
      if (sourceDurationMs <= 0 && cached.durationSeconds > 0) {
        sourceDurationMs = Math.round(cached.durationSeconds * 1000);
      }
      if (cached.maxDurationSeconds > 0) {
        assetMaxDurationSec = cached.maxDurationSeconds;
      }
    } else if (sourceDurationMs <= 0) {
      try {
        const res = await callAuthedUnary(store, MediaService.method.getAsset, { assetId });
        const fetched = res.asset;
        if (fetched?.id) {
          const item = toMediaAssetItem(fetched, serverUrl, isMinor);
          runtimeState.assets.set(item.id, item);
          persistToStore(store, accountKey);
          if (item.durationSeconds > 0) {
            sourceDurationMs = Math.round(item.durationSeconds * 1000);
          }
          if (item.maxDurationSeconds > 0) {
            assetMaxDurationSec = item.maxDurationSeconds;
          }
        }
      } catch (err) {
        lookupError = mediaErrorMessage(err);
      }
    }
  }

  const policyMaxSec = maxDurationSecondsForPurpose(meta.key, isMinor);
  const effectiveMaxSec =
    assetMaxDurationSec > 0 && policyMaxSec > 0
      ? Math.min(assetMaxDurationSec, policyMaxSec)
      : policyMaxSec || assetMaxDurationSec || 180;
  const maxAllowedMs = effectiveMaxSec * 1000;
  const maxAllowedLabel = formatDuration(effectiveMaxSec);

  const trimmedDurationMs = Math.max(0, endMs - startMs);
  const trimmedDurationLabel = formatDuration(Math.round(trimmedDurationMs / 1000));

  let valid = true;
  let withinLimit = true;
  let validationMessage = "";

  if (!Number.isFinite(startMs) || startMs < 0) {
    valid = false;
    withinLimit = false;
    validationMessage = "開始位置（ms）は0以上の値を指定してください。";
  } else if (!Number.isFinite(endMs) || endMs <= startMs) {
    valid = false;
    withinLimit = false;
    validationMessage = "終了位置（ms）は開始位置より大きい値を指定してください。";
  } else if (sourceDurationMs > 0 && endMs > sourceDurationMs) {
    valid = false;
    withinLimit = false;
    validationMessage = `終了位置（${endMs} ms）が元クリップの長さ（${sourceDurationMs} ms）を超えています。`;
  } else if (trimmedDurationMs < MIN_TRIM_DURATION_MS) {
    valid = false;
    withinLimit = false;
    validationMessage = `切り出し区間は最短 ${MIN_TRIM_DURATION_MS} ms（1秒）以上にしてください。`;
  } else if (maxAllowedMs > 0 && trimmedDurationMs > maxAllowedMs) {
    valid = false;
    withinLimit = false;
    validationMessage = `${meta.label}の上限（${maxAllowedLabel} / ${maxAllowedMs} ms）を超えています。終了位置を短くしてください。`;
  } else {
    validationMessage = bridge.customModulesLoaded
      ? `切り出し範囲は有効です（${trimmedDurationLabel}）。ネイティブトリマーで書き出し可能です。`
      : `切り出し範囲は有効です（${trimmedDurationLabel} / 上限 ${maxAllowedLabel}）。実機ファイル書き出しは Phase 3 tokuly-trim ブリッジ接続後に実行されます。`;
  }

  const bridgeStatusLabel = bridge.customModulesLoaded
    ? `接続済み (${bridge.phase})`
    : `未接続 · ${bridge.phase}`;

  return {
    ok: true,
    valid,
    assetId,
    purposeKey: meta.key,
    purposeLabel: meta.label,
    startMs: Math.max(0, startMs),
    endMs: Math.max(0, endMs),
    sourceDurationMs: Math.max(0, sourceDurationMs),
    trimmedDurationMs,
    trimmedDurationLabel,
    maxAllowedMs,
    maxAllowedLabel,
    withinLimit,
    bridgeModuleName: "tokuly-trim",
    bridgePhase: bridge.phase,
    bridgeReady: bridge.customModulesLoaded,
    bridgeStatusLabel,
    canExecuteOnDevice: valid && bridge.customModulesLoaded,
    validationMessage,
    error: lookupError,
  };
}

/** Fetches Open Graph link preview metadata via `MediaService.GetLinkPreview`. */
export async function mediaGetLinkPreview(
  args: [string],
  store: Store,
): Promise<MediaLinkPreviewResult> {
  const targetUrl = (args[0] ?? "").trim();
  const empty = (error = ""): MediaLinkPreviewResult => ({
    ok: false,
    found: false,
    url: targetUrl,
    title: "",
    description: "",
    siteName: "",
    imageUrl: "",
    embedProvider: "",
    embedId: "",
    error,
  });

  if (!targetUrl) return empty("URLを入力してください。");
  const { accountKey, serverUrl } = syncRuntimeAccount(store);
  if (!accountKey) return empty("ログインが必要です。");

  try {
    const res = await callAuthedUnary(store, MediaService.method.getLinkPreview, {
      url: targetUrl,
    });
    const p = res.preview;
    if (!p) {
      return { ...empty(""), ok: true, found: false };
    }
    return {
      ok: true,
      found: true,
      url: p.url || targetUrl,
      title: p.title ?? "",
      description: p.description ?? "",
      siteName: p.siteName ?? "",
      imageUrl: resolveMediaUrl(serverUrl, p.imageUrl),
      embedProvider: p.embedProvider ?? "",
      embedId: p.embedId ?? "",
      error: "",
    };
  } catch (err) {
    return empty(mediaErrorMessage(err));
  }
}

export interface MediaNativeTrimResult {
  ok: boolean;
  valid: boolean;
  outputUri: string;
  startMs: number;
  endMs: number;
  durationMs: number;
  mode: string;
  platform: string;
  fallback: boolean;
  validationMessage: string;
  error: string;
}

/** Validates trim ranges and runs native `tokuly-trim` when available. */
export async function mediaRunNativeTrim(
  args: [string, string, string, number, number, number, boolean],
  store: Store,
  _storage?: Storage,
  native?: NativeModule | null,
): Promise<MediaNativeTrimResult> {
  const [assetId, purposeKey, rawUri, startMs, endMs, sourceDurationMs, isMinor] = args;
  const spec = await mediaCheckTrimSpec(
    [assetId, purposeKey, startMs, endMs, sourceDurationMs, isMinor],
    store,
  );
  if (!spec.valid) {
    return {
      ok: false,
      valid: false,
      outputUri: "",
      startMs: spec.startMs,
      endMs: spec.endMs,
      durationMs: 0,
      mode: "validation",
      platform: "none",
      fallback: true,
      validationMessage: spec.validationMessage,
      error: spec.error || spec.validationMessage,
    };
  }
  const sourceUri = rawUri.trim() || (assetId.trim() ? `app:/media/${assetId.trim()}.mp4` : "");
  const trimmed = await trimNativeVideo(native, {
    uri: sourceUri,
    startMs: spec.startMs,
    endMs: spec.endMs,
  });
  return {
    ok: trimmed.ok,
    valid: trimmed.ok,
    outputUri: trimmed.outputUri,
    startMs: trimmed.startMs,
    endMs: trimmed.endMs,
    durationMs: trimmed.durationMs,
    mode: trimmed.mode,
    platform: trimmed.platform,
    fallback: trimmed.fallback,
    validationMessage: trimmed.ok
      ? `トリム完了 (${trimmed.mode} / ${trimmed.durationMs} ms)`
      : trimmed.error,
    error: trimmed.error,
  };
}

export const mediaHandlers = {
  mediaLoadLibrary,
  mediaLookupAsset,
  mediaDeleteAsset,
  mediaCreateUpload,
  mediaExecuteUpload,
  mediaCompleteUpload,
  mediaAbortUpload,
  mediaLoadUploadQueue,
  mediaLoadCaptureState,
  mediaRegisterCapture,
  mediaCheckTrimSpec,
  mediaRunNativeTrim,
  mediaGetLinkPreview,
} as const;
