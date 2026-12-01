import type { MessageInitShape } from "@bufbuild/protobuf";
import type { Store } from "../../../app.contract.d.ts";
import {
  AnswerAudience,
  AskerAudience,
  AskModerationService,
  BlockSource,
  ComplimentService,
  type Flame,
  type Hint,
  HintKind,
  type PollQuestionEntry,
  type Prompt,
  type PromptResponse,
  PromptService,
  type Question,
  type QuestionBox,
  QuestionBoxService,
  QuestionFolder,
  ResponseFilter,
  type Round,
  RoundState,
  type SenderBlock,
  type SenderRecord,
  SentState,
  type Settings,
  type TopFlameEntry,
  type UpdateSettingsRequestSchema,
} from "../../../gen/tokuly/ask/v1/ask_pb.ts";
import { type LocalizedText, SubjectType } from "../../../gen/tokuly/common/v1/common_pb.ts";
import {
  type Comment,
  CommentService,
  CommentSort,
  ReportCategory,
  ReportService,
} from "../../../gen/tokuly/engagement/v1/engagement_pb.ts";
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

export const ASK_QUESTION_MAX = 300;
export const ASK_ANSWER_MAX = 1000;
export const ASK_PROMPT_MAX = 100;
export const ASK_BOX_PROMPT_MAX = 80;
export const ASK_MUTED_WORDS_MAX = 100;
export const ASK_MUTED_WORD_LEN_MAX = 30;

export interface AskBoxSettingsItem {
  boxOpen: boolean;
  audience: string;
  audienceLabel: string;
  boxPrompt: string;
  allowSigned: boolean;
  allowImages: boolean;
  mutedWordsCsv: string;
  mutedWordsCount: number;
  inPolls: boolean;
  allowHints: boolean;
  minorRestricted: boolean;
  minorNotice: string;
}

export interface AskInboxCountsItem {
  unread: number;
  inbox: number;
  answered: number;
  archived: number;
  filtered: number;
}

export interface AskQuestionItem {
  id: string;
  ownerId: string;
  ownerHandle: string;
  ownerDisplayName: string;
  ownerAvatarUrl: string;
  text: string;
  imageUrl: string;
  anonymous: boolean;
  askerId: string;
  askerHandle: string;
  askerDisplayName: string;
  askerLabel: string;
  createdAtMs: number;
  createdAtLabel: string;
  hasAnswer: boolean;
  answerText: string;
  answerImageUrl: string;
  answerStampName: string;
  answerAudience: string;
  answerAudienceLabel: string;
  answeredAtLabel: string;
  answerEdited: boolean;
  folder: string;
  folderLabel: string;
  read: boolean;
  sentByMe: boolean;
  sentState: string;
  sentStateLabel: string;
  likeCount: number;
  commentCount: number;
  path: string;
}

export interface AskPromptItem {
  id: string;
  ownerId: string;
  ownerHandle: string;
  ownerDisplayName: string;
  text: string;
  emoji: string;
  open: boolean;
  statusLabel: string;
  createdAtLabel: string;
  closesAtLabel: string;
  publishedCount: number;
  responseCount: number;
  unseenCount: number;
  heldCount: number;
  responded: boolean;
  canRespond: boolean;
  anonymousAvailable: boolean;
  isMine: boolean;
  path: string;
}

export interface AskPromptResponseItem {
  id: string;
  promptId: string;
  text: string;
  anonymous: boolean;
  responderHandle: string;
  responderName: string;
  createdAtLabel: string;
  published: boolean;
  held: boolean;
  seen: boolean;
  sentByMe: boolean;
}

export interface AskPollChoiceItem {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
}

export interface AskPollRoundItem {
  roundId: string;
  state: string;
  pollCount: number;
  answeredCount: number;
  pollId: string;
  position: number;
  questionId: string;
  questionText: string;
  questionEmoji: string;
  shufflesLeft: number;
  nextRoundAtLabel: string;
  rewardCoins: number;
  choices: AskPollChoiceItem[];
  error: string;
}

export interface AskFlameHintItem {
  kind: string;
  text: string;
  value: string;
}

export interface AskFlameItem {
  id: string;
  questionId: string;
  questionText: string;
  questionEmoji: string;
  createdAtLabel: string;
  seen: boolean;
  nextHintPrice: number;
  hintsCount: number;
  hintsSummary: string;
  hints: AskFlameHintItem[];
}

export interface AskTopFlameItem {
  rank: number;
  userId: string;
  handle: string;
  displayName: string;
  count: number;
}

export interface AskSenderBlockItem {
  id: string;
  source: string;
  sourceLabel: string;
  preview: string;
  createdAtLabel: string;
}

export interface AskCommentItem {
  id: string;
  authorHandle: string;
  authorName: string;
  text: string;
  createdAtLabel: string;
  likeCount: number;
}

export interface AskHomeResult {
  myHandle: string;
  settings: AskBoxSettingsItem;
  counts: AskInboxCountsItem;
  qaFeed: AskQuestionItem[];
  sentQuestions: AskQuestionItem[];
  friendPrompts: AskPromptItem[];
  myPrompts: AskPromptItem[];
  pollRound: AskPollRoundItem;
  flamesTotal: number;
  flamesUnseen: number;
  flamesThisWeek: number;
  flames: AskFlameItem[];
  topFlames: AskTopFlameItem[];
  myWeeklyFlames: number;
  minorNotice: string;
  error: string;
}

export interface AskBoxResult {
  found: boolean;
  ownerId: string;
  ownerHandle: string;
  ownerDisplayName: string;
  open: boolean;
  prompt: string;
  audience: string;
  audienceLabel: string;
  allowSigned: boolean;
  allowImages: boolean;
  canAsk: boolean;
  anonymousAvailable: boolean;
  minorAnonymousRestricted: boolean;
  minorNotice: string;
  shareUrl: string;
  answerCount: number;
  answers: AskQuestionItem[];
  error: string;
}

export interface AskInboxResult {
  folder: string;
  counts: AskInboxCountsItem;
  questions: AskQuestionItem[];
  sentQuestions: AskQuestionItem[];
  blocks: AskSenderBlockItem[];
  settings: AskBoxSettingsItem;
  minorNotice: string;
  error: string;
}

export interface AskDetailResult {
  found: boolean;
  kind: string;
  itemId: string;
  isOwner: boolean;
  reportedInSession: boolean;
  blockedInSession: boolean;
  question: AskQuestionItem;
  comments: AskCommentItem[];
  prompt: AskPromptItem;
  promptResponses: AskPromptResponseItem[];
  myPromptResponseText: string;
  flame: AskFlameItem;
  minorNotice: string;
  error: string;
}

export interface AskActionResult {
  ok: boolean;
  id: string;
  status: string;
  message: string;
  error: string;
}

export interface AskPollActionResult {
  ok: boolean;
  round: AskPollRoundItem;
  message: string;
  error: string;
}

export interface AskHintBuyResult {
  ok: boolean;
  flame: AskFlameItem;
  hintText: string;
  coinsSpent: number;
  error: string;
}

export interface AskInspectResult {
  ok: boolean;
  senderHandle: string;
  senderName: string;
  recipientHandle: string;
  signed: boolean;
  dropped: boolean;
  senderBanned: boolean;
  preview: string;
  error: string;
}

export interface AskPollBankItem {
  id: string;
  textJa: string;
  textEn: string;
  emoji: string;
  enabled: boolean;
  builtIn: boolean;
  useCount: number;
}

export interface AskPollBankResult {
  questions: AskPollBankItem[];
  error: string;
}

export interface AskRuntimeSnapshot {
  accountId: string;
  unreadCount: number;
  unseenFlames: number;
  boxOpen: boolean;
  boxAudience: string;
  mutedWords: string[];
  reportedQuestionIds: string[];
  blockedQuestionIds: string[];
  hintSeq: number;
}

const runtimeState: {
  accountId: string;
  unreadCount: number;
  unseenFlames: number;
  boxOpen: boolean;
  boxAudience: string;
  mutedWords: string[];
  reportedQuestionIds: Set<string>;
  blockedQuestionIds: Set<string>;
  hintSeq: number;
} = {
  accountId: "",
  unreadCount: 0,
  unseenFlames: 0,
  boxOpen: false,
  boxAudience: "friends",
  mutedWords: [],
  reportedQuestionIds: new Set(),
  blockedQuestionIds: new Set(),
  hintSeq: 0,
};

function resetAskRuntimeState(): void {
  runtimeState.accountId = "";
  runtimeState.unreadCount = 0;
  runtimeState.unseenFlames = 0;
  runtimeState.boxOpen = false;
  runtimeState.boxAudience = "friends";
  runtimeState.mutedWords = [];
  runtimeState.reportedQuestionIds.clear();
  runtimeState.blockedQuestionIds.clear();
  runtimeState.hintSeq = 0;
}

function syncRuntimeAccount(store: Store): void {
  const ctx = activeAuthContext(store);
  const nextAccountId = ctx?.accountId ?? "";
  if (runtimeState.accountId !== nextAccountId) {
    resetAskRuntimeState();
    runtimeState.accountId = nextAccountId;
  }
}

registerForget("ask", () => {
  resetAskRuntimeState();
});

export function getAskRuntimeSnapshotForTests(): AskRuntimeSnapshot {
  return {
    accountId: runtimeState.accountId,
    unreadCount: runtimeState.unreadCount,
    unseenFlames: runtimeState.unseenFlames,
    boxOpen: runtimeState.boxOpen,
    boxAudience: runtimeState.boxAudience,
    mutedWords: [...runtimeState.mutedWords],
    reportedQuestionIds: [...runtimeState.reportedQuestionIds],
    blockedQuestionIds: [...runtimeState.blockedQuestionIds],
    hintSeq: runtimeState.hintSeq,
  };
}

const ASK_ERROR_MESSAGES_JA: Record<string, string> = {
  BOX_NOT_FOUND: "質問箱が見つかりませんでした。",
  BOX_CLOSED: "この質問箱は現在お休み中です。",
  CANNOT_ASK_SELF: "自分自身の質問箱には質問を送れません。",
  FRIENDS_ONLY: "この質問箱はともだちだけが質問できます。",
  SIGNED_NOT_ALLOWED: "この質問箱は匿名のみ受付可能です（名前つきは利用できません）。",
  AUDIENCE_TOO_SMALL:
    "相手のともだちが3人未満のため匿名では送信できません。名前つき送信をお試しください。",
  IMAGES_NOT_ALLOWED: "この質問箱では画像添付が許可されていません。",
  QUESTION_TEXT_INVALID: "質問は1文字以上300文字以内で入力してください。",
  BOX_PROMPT_INVALID: "ひとことは80文字以内で入力してください。",
  MUTED_WORDS_INVALID: "NGワードは100個以内（各30文字以内・空欄不可）で入力してください。",
  QUESTION_NOT_FOUND: "質問が見つかりませんでした。",
  QUESTION_ALREADY_ANSWERED: "この質問はすでに回答済みです。",
  QUESTION_NOT_ANSWERED: "この質問にはまだ回答がありません。",
  ANSWER_EMPTY: "回答本文を入力してください。",
  ANSWER_TEXT_INVALID: "回答は1000文字以内で入力してください。",
  AUDIENCE_INVALID: "公開範囲の指定が正しくありません。",
  FOLDER_INVALID: "フォルダの指定が正しくありません。",
  BLOCK_TARGET_REQUIRED: "ブロック対象が指定されていません。",
  BLOCK_TARGET_NOT_FOUND: "ブロック対象の送信元が見つかりませんでした。",
  BLOCK_NOT_FOUND: "このブロックはすでに解除されています。",
  PROMPT_NOT_FOUND: "お題が見つかりませんでした。",
  PROMPT_CLOSED: "このお題はすでに締め切られています。",
  CANNOT_RESPOND_TO_OWN: "自分のお題には回答できません。",
  ALREADY_RESPONDED: "このお題にはすでに回答済みです。",
  RESPONSE_TEXT_INVALID: "お題への回答は1文字以上300文字以内で入力してください。",
  PROMPT_TEXT_INVALID: "お題は1文字以上100文字以内で入力してください。",
  PROMPT_DURATION_INVALID: "募集時間は10分〜7日間の範囲で指定してください。",
  TOO_MANY_OPEN_PROMPTS: "同時に公開できるお題の上限に達しています。",
  RESPONSE_NOT_FOUND: "お題の回答が見つかりませんでした。",
  NOT_ENOUGH_FRIENDS: "ほめ投票には参加中のともだちが4人以上必要です（各自ともだち3人以上）。",
  POLLS_UNAVAILABLE: "現在利用できるほめ投票の質問がありません。",
  POLL_NOT_CURRENT: "この投票はすでに切り替わっています。最新の投票を読み込んでください。",
  CHOICE_INVALID: "選択したともだちは現在選べません。",
  ROUND_NOT_ACTIVE: "現在のラウンドはクールダウン中です。",
  NO_SHUFFLES_LEFT: "この投票のシャッフル回数が上限に達しました。",
  FLAME_NOT_FOUND: "ほめことばが見つかりませんでした。",
  HINTS_UNAVAILABLE: "このほめことばはヒント機能がオフに設定されています。",
  NO_MORE_HINTS: "これ以上ヒントはありません。",
  INSUFFICIENT_COINS: "コインが不足しています。",
  IDEMPOTENCY_KEY_INVALID: "購入処理の識別キーが正しくありません。",
  CONFLICT_OF_INTEREST: "自分宛または自分が送った項目はモデレーション参照できません。",
  POLL_QUESTION_NOT_FOUND: "投票の質問項目が見つかりませんでした。",
  POLL_QUESTION_INVALID: "質問テキストは日本語・英語どちらも1〜80文字で入力してください。",
  BOX_BUSY: "ただいま質問が集中しています。少し時間を置いてやり直してください。",
  ALREADY_REPORTED: "すでに通報済みです。運営チームの確認をお待ちください。",
  CANNOT_REPORT_OWN: "自分自身の質問や回答は通報できません。",
};

function askReadError(error: unknown): string {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = ASK_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return mapped;
  }
  return toUserErrorMessage(error);
}

function askActionError(error: unknown): ReplyShape {
  if (isBakeError(error)) throw error;
  if (error instanceof RpcError && error.tokulyCode) {
    const mapped = ASK_ERROR_MESSAGES_JA[error.tokulyCode];
    if (mapped) return { ok: false, error: mapped };
  }
  return errReply(error);
}

function failAction(error: string, id = "", status = ""): AskActionResult {
  return { ok: false, id, status, message: "", error };
}

function okAction(message: string, id = "", status = "ok"): AskActionResult {
  return { ok: true, id, status, message, error: "" };
}

function charCount(text: string): number {
  return Array.from(text).length;
}

function containsRestrictedExternalUrl(text: string): boolean {
  return /(https?:\/\/|www\.|line\.me\/|discord\.gg\/|t\.me\/)/i.test(text);
}

function minorSafetyNotice(isMinor: boolean): string {
  return isMinor
    ? "未成年保護モードが有効です：公開質問箱への匿名送信・外部URL送信・一般公開回答は制限され、ともだち限定の安全設定が適用されます。"
    : "";
}

function enforceMinorTextSafety(text: string, isMinor: boolean): string {
  if (isMinor && containsRestrictedExternalUrl(text)) {
    return "未成年保護モードでは外部URLや外部SNSリンクを含む内容を送信できません。";
  }
  return "";
}

function enforceMinorQuestionSafety(
  isMinor: boolean,
  anonymous: boolean,
  boxAudienceHint: string,
): string {
  if (isMinor && anonymous && boxAudienceHint === "signed_in") {
    return "未成年保護モードでは、公開設定（Tokulyのみんな）の質問箱へ匿名で送ることは制限されています。名前つき送信またはともだちの質問箱をご利用ください。";
  }
  return "";
}

function enforceMinorSettingsSafety(
  isMinor: boolean,
  audienceKey: string,
  allowImages: boolean,
): string {
  if (isMinor && audienceKey === "signed_in") {
    return "未成年保護モードでは質問できる相手を「ともだちだけ」に限定する必要があります。";
  }
  if (isMinor && allowImages) {
    return "未成年保護モードでは質問・お題への画像添付は許可できません。";
  }
  return "";
}

function enforceMinorAnswerSafety(isMinor: boolean, audienceKey: string): string {
  if (isMinor && audienceKey === "public") {
    return "未成年保護モードでは回答の公開範囲を「ともだち」または「ひみつ」に設定してください。";
  }
  return "";
}

function localizedTextJa(lt: LocalizedText | undefined): string {
  if (!lt) return "";
  return (lt.ja ?? "").trim() || (lt.en ?? "").trim();
}

function askerAudienceKey(aud: AskerAudience | undefined): string {
  switch (aud) {
    case AskerAudience.SIGNED_IN:
      return "signed_in";
    default:
      return "friends";
  }
}

function askerAudienceLabel(key: string): string {
  return key === "signed_in" ? "Tokulyのみんな" : "ともだちだけ";
}

function parseAskerAudience(raw: string): AskerAudience {
  return raw.trim().toLowerCase() === "signed_in" ? AskerAudience.SIGNED_IN : AskerAudience.FRIENDS;
}

function answerAudienceKey(aud: AnswerAudience | undefined): string {
  switch (aud) {
    case AnswerAudience.FRIENDS:
      return "friends";
    case AnswerAudience.PRIVATE:
      return "private";
    default:
      return "public";
  }
}

function answerAudienceLabel(key: string): string {
  switch (key) {
    case "friends":
      return "ともだち限定";
    case "private":
      return "ひみつ（質問者のみ）";
    default:
      return "みんなに公開";
  }
}

function parseAnswerAudience(raw: string, isMinor = false): AnswerAudience {
  const key = raw.trim().toLowerCase();
  if (key === "private") return AnswerAudience.PRIVATE;
  if (key === "friends") return AnswerAudience.FRIENDS;
  if (key === "public") return isMinor ? AnswerAudience.FRIENDS : AnswerAudience.PUBLIC;
  return isMinor ? AnswerAudience.FRIENDS : AnswerAudience.PUBLIC;
}

function questionFolderKey(folder: QuestionFolder | undefined): string {
  switch (folder) {
    case QuestionFolder.ANSWERED:
      return "answered";
    case QuestionFolder.ARCHIVED:
      return "archived";
    case QuestionFolder.FILTERED:
      return "filtered";
    default:
      return "inbox";
  }
}

function questionFolderLabel(key: string): string {
  switch (key) {
    case "answered":
      return "回答済み";
    case "archived":
      return "アーカイブ";
    case "filtered":
      return "フィルター";
    case "sent":
      return "送った質問";
    default:
      return "新着";
  }
}

function parseQuestionFolder(raw: string): QuestionFolder {
  switch (raw.trim().toLowerCase()) {
    case "answered":
      return QuestionFolder.ANSWERED;
    case "archived":
      return QuestionFolder.ARCHIVED;
    case "filtered":
      return QuestionFolder.FILTERED;
    default:
      return QuestionFolder.INBOX;
  }
}

function sentStateKey(state: SentState | undefined): string {
  switch (state) {
    case SentState.WAITING:
      return "waiting";
    case SentState.ANSWERED:
      return "answered";
    default:
      return "";
  }
}

function sentStateLabel(key: string): string {
  if (key === "answered") return "回答あり";
  if (key === "waiting") return "回答まち";
  return "";
}

function blockSourceKey(source: BlockSource | undefined): string {
  switch (source) {
    case BlockSource.PROMPT_RESPONSE:
      return "prompt_response";
    case BlockSource.FLAME:
      return "flame";
    default:
      return "question";
  }
}

function blockSourceLabel(key: string): string {
  if (key === "prompt_response") return "お題の回答";
  if (key === "flame") return "ほめことば🔥";
  return "質問";
}

function hintKindKey(kind: HintKind | undefined): string {
  switch (kind) {
    case HintKind.INITIAL:
      return "initial";
    case HintKind.SCHOOL:
      return "school";
    case HintKind.FRIEND_MONTHS:
      return "friend_months";
    default:
      return "unknown";
  }
}

function emptySettings(isMinor = false): AskBoxSettingsItem {
  const audience = "friends";
  return {
    boxOpen: false,
    audience,
    audienceLabel: askerAudienceLabel(audience),
    boxPrompt: "なんでも質問してね！",
    allowSigned: true,
    allowImages: false,
    mutedWordsCsv: "",
    mutedWordsCount: 0,
    inPolls: true,
    allowHints: true,
    minorRestricted: isMinor,
    minorNotice: minorSafetyNotice(isMinor),
  };
}

function mapSettings(s: Settings | undefined, isMinor: boolean): AskBoxSettingsItem {
  if (!s) return emptySettings(isMinor);
  const audience = isMinor ? "friends" : askerAudienceKey(s.audience);
  const words = (s.mutedWords ?? []).map((w) => w.trim()).filter((w) => w.length > 0);
  return {
    boxOpen: Boolean(s.boxOpen),
    audience,
    audienceLabel: askerAudienceLabel(audience),
    boxPrompt: (s.boxPrompt ?? "").trim() || "なんでも質問してね！",
    allowSigned: Boolean(s.allowSigned),
    allowImages: isMinor ? false : Boolean(s.allowImages),
    mutedWordsCsv: words.join(", "),
    mutedWordsCount: words.length,
    inPolls: Boolean(s.inPolls),
    allowHints: Boolean(s.allowHints),
    minorRestricted: isMinor,
    minorNotice: minorSafetyNotice(isMinor),
  };
}

function emptyCounts(): AskInboxCountsItem {
  return { unread: 0, inbox: 0, answered: 0, archived: 0, filtered: 0 };
}

function mapCounts(c?: {
  unread?: number;
  inbox?: number;
  answered?: number;
  archived?: number;
  filtered?: number;
}): AskInboxCountsItem {
  return {
    unread: safeInt(c?.unread),
    inbox: safeInt(c?.inbox),
    answered: safeInt(c?.answered),
    archived: safeInt(c?.archived),
    filtered: safeInt(c?.filtered),
  };
}

function emptyQuestionItem(): AskQuestionItem {
  return {
    id: "",
    ownerId: "",
    ownerHandle: "",
    ownerDisplayName: "",
    ownerAvatarUrl: "",
    text: "",
    imageUrl: "",
    anonymous: true,
    askerId: "",
    askerHandle: "",
    askerDisplayName: "",
    askerLabel: "匿名さん",
    createdAtMs: 0,
    createdAtLabel: "",
    hasAnswer: false,
    answerText: "",
    answerImageUrl: "",
    answerStampName: "",
    answerAudience: "public",
    answerAudienceLabel: "みんなに公開",
    answeredAtLabel: "",
    answerEdited: false,
    folder: "inbox",
    folderLabel: "新着",
    read: false,
    sentByMe: false,
    sentState: "",
    sentStateLabel: "",
    likeCount: 0,
    commentCount: 0,
    path: "",
  };
}

function mapQuestionItem(q: Question): AskQuestionItem {
  const owner = q.owner;
  const ownerHandle = owner?.handle ?? "";
  const ownerDisplayName = (owner?.displayName ?? "") || (ownerHandle ? `@${ownerHandle}` : "");
  const asker = q.asker;
  const askerHandle = asker?.handle ?? "";
  const askerDisplayName = (asker?.displayName ?? "") || (askerHandle ? `@${askerHandle}` : "");
  const anonymous = Boolean(q.anonymous);
  const askerLabel = anonymous
    ? "匿名さん"
    : askerDisplayName || (askerHandle ? `@${askerHandle}` : "名前つきユーザー");
  const ans = q.answer;
  const hasAnswer = Boolean(ans);
  const ansAudKey = ans ? answerAudienceKey(ans.audience) : "public";
  const folder = questionFolderKey(q.folder);
  const sentState = sentStateKey(q.sentState);
  const createdAtMs = timestampToEpochMs(q.createdAt);

  return {
    id: q.id ?? "",
    ownerId: owner?.id ?? "",
    ownerHandle,
    ownerDisplayName,
    ownerAvatarUrl: owner?.avatar?.url ?? "",
    text: q.text ?? "",
    imageUrl: q.image?.url ?? "",
    anonymous,
    askerId: asker?.id ?? "",
    askerHandle,
    askerDisplayName,
    askerLabel,
    createdAtMs,
    createdAtLabel: formatRelativeDate(createdAtMs),
    hasAnswer,
    answerText: ans?.text ?? "",
    answerImageUrl: ans?.image?.url ?? "",
    answerStampName: ans?.stamp?.name ?? "",
    answerAudience: ansAudKey,
    answerAudienceLabel: answerAudienceLabel(ansAudKey),
    answeredAtLabel: formatRelativeDate(timestampToEpochMs(ans?.answeredAt)),
    answerEdited: Boolean(ans?.editedAt && timestampToEpochMs(ans.editedAt) > 0),
    folder,
    folderLabel: questionFolderLabel(folder),
    read: Boolean(q.read),
    sentByMe: Boolean(q.sentByMe),
    sentState,
    sentStateLabel: sentStateLabel(sentState),
    likeCount: safeInt(q.likeCount),
    commentCount: safeInt(q.commentCount),
    path: q.path ?? "",
  };
}

function emptyPromptItem(): AskPromptItem {
  return {
    id: "",
    ownerId: "",
    ownerHandle: "",
    ownerDisplayName: "",
    text: "",
    emoji: "💭",
    open: false,
    statusLabel: "しめきり",
    createdAtLabel: "",
    closesAtLabel: "",
    publishedCount: 0,
    responseCount: 0,
    unseenCount: 0,
    heldCount: 0,
    responded: false,
    canRespond: false,
    anonymousAvailable: false,
    isMine: false,
    path: "",
  };
}

function mapPromptItem(p: Prompt, myAccountId: string): AskPromptItem {
  const owner = p.owner;
  const ownerId = owner?.id ?? "";
  const ownerHandle = owner?.handle ?? "";
  const ownerDisplayName = (owner?.displayName ?? "") || (ownerHandle ? `@${ownerHandle}` : "");
  const open = Boolean(p.open);
  return {
    id: p.id ?? "",
    ownerId,
    ownerHandle,
    ownerDisplayName,
    text: p.text ?? "",
    emoji: (p.emoji ?? "").trim() || "💭",
    open,
    statusLabel: open ? "受付中" : "しめきり",
    createdAtLabel: formatRelativeDate(timestampToEpochMs(p.createdAt)),
    closesAtLabel: formatRelativeDate(timestampToEpochMs(p.closesAt)),
    publishedCount: safeInt(p.publishedCount),
    responseCount: safeInt(p.responseCount),
    unseenCount: safeInt(p.unseenCount),
    heldCount: safeInt(p.heldCount),
    responded: Boolean(p.responded),
    canRespond: Boolean(p.canRespond),
    anonymousAvailable: Boolean(p.anonymousAvailable),
    isMine: Boolean(myAccountId && ownerId === myAccountId),
    path: p.path ?? "",
  };
}

function mapPromptResponseItem(r: PromptResponse): AskPromptResponseItem {
  const responder = r.responder;
  const handle = responder?.handle ?? "";
  const name =
    r.anonymous || !responder
      ? "匿名さん"
      : (responder.displayName ?? "") || (handle ? `@${handle}` : "ともだち");
  return {
    id: r.id ?? "",
    promptId: r.promptId ?? "",
    text: r.text ?? "",
    anonymous: Boolean(r.anonymous),
    responderHandle: r.anonymous ? "" : handle,
    responderName: name,
    createdAtLabel: formatRelativeDate(timestampToEpochMs(r.createdAt)),
    published: Boolean(r.published),
    held: Boolean(r.held),
    seen: Boolean(r.seen),
    sentByMe: Boolean(r.sentByMe),
  };
}

function emptyPollRound(error = ""): AskPollRoundItem {
  return {
    roundId: "",
    state: error ? "unavailable" : "cooldown",
    pollCount: 0,
    answeredCount: 0,
    pollId: "",
    position: 0,
    questionId: "",
    questionText: "",
    questionEmoji: "🔥",
    shufflesLeft: 0,
    nextRoundAtLabel: "",
    rewardCoins: 0,
    choices: [],
    error,
  };
}

function mapPollRound(round: Round | undefined, error = ""): AskPollRoundItem {
  if (!round) return emptyPollRound(error);
  const poll = round.poll;
  const state =
    round.state === RoundState.ACTIVE
      ? "active"
      : round.state === RoundState.COOLDOWN
        ? "cooldown"
        : "unavailable";
  return {
    roundId: round.id ?? "",
    state,
    pollCount: safeInt(round.pollCount),
    answeredCount: safeInt(round.answeredCount),
    pollId: poll?.id ?? "",
    position: safeInt(poll?.position),
    questionId: poll?.question?.id ?? "",
    questionText: localizedTextJa(poll?.question?.text),
    questionEmoji: (poll?.question?.emoji ?? "").trim() || "🔥",
    shufflesLeft: safeInt(poll?.shufflesLeft),
    nextRoundAtLabel: formatRelativeDate(timestampToEpochMs(round.nextRoundAt)),
    rewardCoins: safeInt(round.rewardCoins),
    choices: (poll?.choices ?? []).map((u) => {
      const handle = u.handle ?? "";
      return {
        userId: u.id ?? "",
        handle,
        displayName: (u.displayName ?? "") || (handle ? `@${handle}` : "ともだち"),
        avatarUrl: u.avatar?.url ?? "",
      };
    }),
    error,
  };
}

function mapFlameHint(h: Hint): AskFlameHintItem {
  const kind = hintKindKey(h.kind);
  const text = localizedTextJa(h.text) || h.value || "";
  return {
    kind,
    text,
    value: h.value ?? "",
  };
}

function emptyFlameItem(): AskFlameItem {
  return {
    id: "",
    questionId: "",
    questionText: "",
    questionEmoji: "🔥",
    createdAtLabel: "",
    seen: true,
    nextHintPrice: 0,
    hintsCount: 0,
    hintsSummary: "",
    hints: [],
  };
}

function mapFlameItem(f: Flame): AskFlameItem {
  const hints = (f.hints ?? []).map(mapFlameHint);
  return {
    id: f.id ?? "",
    questionId: f.question?.id ?? "",
    questionText: localizedTextJa(f.question?.text),
    questionEmoji: (f.question?.emoji ?? "").trim() || "🔥",
    createdAtLabel: formatRelativeDate(timestampToEpochMs(f.createdAt)),
    seen: Boolean(f.seen),
    nextHintPrice: safeInt(f.nextHintPrice),
    hintsCount: hints.length,
    hintsSummary: hints
      .map((h) => h.text)
      .filter(Boolean)
      .join(" / "),
    hints,
  };
}

function mapTopFlameEntry(e: TopFlameEntry): AskTopFlameItem {
  const handle = e.user?.handle ?? "";
  return {
    rank: safeInt(e.rank),
    userId: e.user?.id ?? "",
    handle,
    displayName: (e.user?.displayName ?? "") || (handle ? `@${handle}` : "ユーザー"),
    count: safeInt(e.count),
  };
}

function mapSenderBlockItem(b: SenderBlock): AskSenderBlockItem {
  const source = blockSourceKey(b.source);
  return {
    id: b.id ?? "",
    source,
    sourceLabel: blockSourceLabel(source),
    preview: b.preview ?? "",
    createdAtLabel: formatRelativeDate(timestampToEpochMs(b.createdAt)),
  };
}

function mapCommentItem(c: Comment): AskCommentItem {
  const user = c.author?.user;
  const ch = c.author?.channel;
  const handle = user?.handle ?? ch?.handle ?? "";
  const name = (user?.displayName ?? ch?.name ?? "") || (handle ? `@${handle}` : "ユーザー");
  return {
    id: c.id ?? "",
    authorHandle: handle,
    authorName: name,
    text: c.text ?? "",
    createdAtLabel: formatRelativeDate(timestampToEpochMs(c.createdAt)),
    likeCount: safeInt(c.likeCount),
  };
}

function emptyHomeResult(myHandle = "", isMinor = false, error = ""): AskHomeResult {
  return {
    myHandle,
    settings: emptySettings(isMinor),
    counts: emptyCounts(),
    qaFeed: [],
    sentQuestions: [],
    friendPrompts: [],
    myPrompts: [],
    pollRound: emptyPollRound(),
    flamesTotal: 0,
    flamesUnseen: 0,
    flamesThisWeek: 0,
    flames: [],
    topFlames: [],
    myWeeklyFlames: 0,
    minorNotice: minorSafetyNotice(isMinor),
    error,
  };
}

function parseReportCategory(raw: string): ReportCategory {
  switch (raw.trim().toLowerCase()) {
    case "harassment":
      return ReportCategory.HARASSMENT;
    case "hate":
      return ReportCategory.HATE;
    case "sexual":
      return ReportCategory.SEXUAL;
    case "violence":
      return ReportCategory.VIOLENCE;
    case "self_harm":
      return ReportCategory.SELF_HARM;
    case "illegal":
      return ReportCategory.ILLEGAL;
    case "impersonation":
      return ReportCategory.IMPERSONATION;
    case "copyright":
      return ReportCategory.COPYRIGHT;
    case "other":
      return ReportCategory.OTHER;
    default:
      return ReportCategory.SPAM;
  }
}

function formatQuestionWithCategory(text: string, category: string): string {
  const cleanText = text.trim();
  const cat = category.trim().toLowerCase();
  const prefixMap: Record<string, string> = {
    daily: "【日常】",
    school: "【学校】",
    hobby: "【趣味】",
    advice: "【相談】",
    compliment: "【ほめことば】",
    secret: "【ひみつ】",
  };
  const prefix = prefixMap[cat] ?? "";
  if (!prefix || cleanText.startsWith(prefix)) return cleanText;
  return `${prefix} ${cleanText}`;
}

/** Loads Q&A feed, box settings, daily prompts, and compliment polls/flames for `/ask`. */
export async function askLoadHome(
  args: [number, boolean, string] | [number, boolean] | [number] | [],
  store: Store,
): Promise<AskHomeResult> {
  const isMinor = args[1] === true;
  const feedUserArg = typeof args[2] === "string" ? args[2].trim().replace(/^@+/, "") : "";

  try {
    syncRuntimeAccount(store);
    const ctx = activeAuthContext(store);
    if (!ctx) {
      return emptyHomeResult("", isMinor, "ログインが必要です。");
    }

    const feedUser = feedUserArg || ctx.handle || ctx.accountId;

    const [
      settingsSettled,
      countsSettled,
      answersSettled,
      askedSettled,
      friendPromptsSettled,
      myPromptsSettled,
      roundSettled,
      flameSummarySettled,
      flamesSettled,
      topFlamesSettled,
    ] = await Promise.allSettled([
      callAuthedUnary(store, QuestionBoxService.method.getSettings, {}),
      callAuthedUnary(store, QuestionBoxService.method.getInboxCounts, {}),
      callAuthedUnary(store, QuestionBoxService.method.listAnswers, {
        user: feedUser,
        page: { limit: 20, cursor: "" },
      }),
      callAuthedUnary(store, QuestionBoxService.method.listAskedQuestions, {
        page: { limit: 20, cursor: "" },
      }),
      callAuthedUnary(store, PromptService.method.listFriendPrompts, {
        page: { limit: 20, cursor: "" },
      }),
      callAuthedUnary(store, PromptService.method.listPrompts, {
        user: "",
        page: { limit: 20, cursor: "" },
      }),
      callAuthedUnary(store, ComplimentService.method.getRound, {}),
      callAuthedUnary(store, ComplimentService.method.getFlameSummary, {}),
      callAuthedUnary(store, ComplimentService.method.listFlames, {
        page: { limit: 20, cursor: "" },
      }),
      callAuthedUnary(store, ComplimentService.method.getTopFlames, {}),
    ]);

    const settledList = [
      settingsSettled,
      countsSettled,
      answersSettled,
      askedSettled,
      friendPromptsSettled,
      myPromptsSettled,
      roundSettled,
      flameSummarySettled,
      flamesSettled,
      topFlamesSettled,
    ];
    for (const s of settledList) {
      if (s.status === "rejected" && isBakeError(s.reason)) {
        throw s.reason;
      }
    }

    const coreAllRejected =
      settingsSettled.status === "rejected" &&
      countsSettled.status === "rejected" &&
      answersSettled.status === "rejected";
    if (coreAllRejected) {
      return emptyHomeResult(ctx.handle, isMinor, askReadError(settingsSettled.reason));
    }

    const settings =
      settingsSettled.status === "fulfilled"
        ? mapSettings(settingsSettled.value.settings, isMinor)
        : emptySettings(isMinor);
    const counts =
      countsSettled.status === "fulfilled" ? mapCounts(countsSettled.value.counts) : emptyCounts();
    const qaFeed =
      answersSettled.status === "fulfilled"
        ? (answersSettled.value.questions ?? []).map(mapQuestionItem)
        : [];
    const sentQuestions =
      askedSettled.status === "fulfilled"
        ? (askedSettled.value.questions ?? []).map(mapQuestionItem)
        : [];
    const friendPrompts =
      friendPromptsSettled.status === "fulfilled"
        ? (friendPromptsSettled.value.prompts ?? []).map((p) => mapPromptItem(p, ctx.accountId))
        : [];
    const myPrompts =
      myPromptsSettled.status === "fulfilled"
        ? (myPromptsSettled.value.prompts ?? []).map((p) => mapPromptItem(p, ctx.accountId))
        : [];
    const pollRound =
      roundSettled.status === "fulfilled"
        ? mapPollRound(roundSettled.value.round)
        : emptyPollRound(askReadError(roundSettled.reason));
    const flameSummary =
      flameSummarySettled.status === "fulfilled" ? flameSummarySettled.value.summary : undefined;
    const flames =
      flamesSettled.status === "fulfilled"
        ? (flamesSettled.value.flames ?? []).map(mapFlameItem)
        : [];
    const topFlamesRes =
      topFlamesSettled.status === "fulfilled" ? topFlamesSettled.value : undefined;

    runtimeState.unreadCount = counts.unread;
    runtimeState.unseenFlames = safeInt(flameSummary?.unseen);
    runtimeState.boxOpen = settings.boxOpen;
    runtimeState.boxAudience = settings.audience;
    runtimeState.mutedWords = settings.mutedWordsCsv
      ? settings.mutedWordsCsv
          .split(",")
          .map((w) => w.trim())
          .filter(Boolean)
      : [];

    return {
      myHandle: ctx.handle,
      settings,
      counts,
      qaFeed,
      sentQuestions,
      friendPrompts,
      myPrompts,
      pollRound,
      flamesTotal: safeInt(flameSummary?.total),
      flamesUnseen: safeInt(flameSummary?.unseen),
      flamesThisWeek: safeInt(flameSummary?.thisWeek),
      flames,
      topFlames: (topFlamesRes?.entries ?? []).map(mapTopFlameEntry),
      myWeeklyFlames: safeInt(topFlamesRes?.myCount),
      minorNotice: minorSafetyNotice(isMinor),
      error: "",
    };
  } catch (error) {
    return emptyHomeResult("", isMinor, askReadError(error));
  }
}

/** Loads a user's question box metadata and answered Q&A items. */
export async function askLoadBox(
  args: [string, number, boolean] | [string, boolean] | [string],
  store: Store,
): Promise<AskBoxResult> {
  const userInput = (args[0] ?? "").trim().replace(/^@+/, "");
  const isMinor = typeof args[2] === "boolean" ? args[2] : args[1] === true;

  const emptyBox = (error = ""): AskBoxResult => ({
    found: false,
    ownerId: "",
    ownerHandle: userInput,
    ownerDisplayName: userInput ? `@${userInput}` : "",
    open: false,
    prompt: "",
    audience: "friends",
    audienceLabel: "ともだちだけ",
    allowSigned: false,
    allowImages: false,
    canAsk: false,
    anonymousAvailable: false,
    minorAnonymousRestricted: isMinor,
    minorNotice: minorSafetyNotice(isMinor),
    shareUrl: "",
    answerCount: 0,
    answers: [],
    error,
  });

  if (!userInput) {
    return emptyBox("");
  }

  try {
    syncRuntimeAccount(store);
    const boxRes = await callAuthedUnary(store, QuestionBoxService.method.getBox, {
      user: userInput,
    });
    const box: QuestionBox | undefined = boxRes.box;
    if (!box?.owner) {
      return emptyBox("質問箱が見つかりませんでした。");
    }

    const ansRes = await callAuthedUnary(store, QuestionBoxService.method.listAnswers, {
      user: box.owner.id || box.owner.handle || userInput,
      page: { limit: 20, cursor: "" },
    }).catch((err) => {
      if (isBakeError(err)) throw err;
      return undefined;
    });

    const audKey = askerAudienceKey(box.audience);
    const minorAnonymousRestricted = isMinor && (audKey === "signed_in" || !box.anonymousAvailable);
    const minorNotice = minorAnonymousRestricted
      ? "未成年保護モード：公開設定の相手や少人数ボックスへの匿名送信は制限されています。名前つき送信またはともだちの質問箱のみ利用できます。"
      : minorSafetyNotice(isMinor);

    return {
      found: true,
      ownerId: box.owner.id ?? "",
      ownerHandle: box.owner.handle ?? "",
      ownerDisplayName:
        (box.owner.displayName ?? "") || (box.owner.handle ? `@${box.owner.handle}` : ""),
      open: Boolean(box.open),
      prompt: box.prompt ?? "",
      audience: audKey,
      audienceLabel: askerAudienceLabel(audKey),
      allowSigned: Boolean(box.allowSigned),
      allowImages: isMinor ? false : Boolean(box.allowImages),
      canAsk: Boolean(box.canAsk),
      anonymousAvailable: Boolean(box.anonymousAvailable) && !minorAnonymousRestricted,
      minorAnonymousRestricted,
      minorNotice,
      shareUrl: box.shareUrl ?? "",
      answerCount: safeInt(box.answerCount),
      answers: (ansRes?.questions ?? []).map(mapQuestionItem),
      error: "",
    };
  } catch (error) {
    return emptyBox(askReadError(error));
  }
}

/** Loads the caller's ask inbox queue (or sent questions), counts, blocks, and filter settings. */
export async function askLoadInbox(
  args: [number, string, boolean] | [number, string] | [number] | [],
  store: Store,
): Promise<AskInboxResult> {
  const rawFolder = typeof args[1] === "string" ? args[1].trim().toLowerCase() : "inbox";
  const folder =
    rawFolder === "answered" ||
    rawFolder === "archived" ||
    rawFolder === "filtered" ||
    rawFolder === "sent"
      ? rawFolder
      : "inbox";
  const isMinor = args[2] === true;

  const emptyInbox = (error = ""): AskInboxResult => ({
    folder,
    counts: emptyCounts(),
    questions: [],
    sentQuestions: [],
    blocks: [],
    settings: emptySettings(isMinor),
    minorNotice: minorSafetyNotice(isMinor),
    error,
  });

  try {
    syncRuntimeAccount(store);
    const ctx = activeAuthContext(store);
    if (!ctx) {
      return emptyInbox("ログインが必要です。");
    }

    const listPromise =
      folder === "sent"
        ? callAuthedUnary(store, QuestionBoxService.method.listAskedQuestions, {
            page: { limit: 50, cursor: "" },
          })
        : callAuthedUnary(store, QuestionBoxService.method.listInbox, {
            folder: parseQuestionFolder(folder),
            page: { limit: 50, cursor: "" },
          });

    const [listSettled, countsSettled, blocksSettled, settingsSettled, sentSettled] =
      await Promise.allSettled([
        listPromise,
        callAuthedUnary(store, QuestionBoxService.method.getInboxCounts, {}),
        callAuthedUnary(store, QuestionBoxService.method.listSenderBlocks, {
          page: { limit: 50, cursor: "" },
        }),
        callAuthedUnary(store, QuestionBoxService.method.getSettings, {}),
        folder === "sent"
          ? Promise.resolve(undefined)
          : callAuthedUnary(store, QuestionBoxService.method.listAskedQuestions, {
              page: { limit: 30, cursor: "" },
            }),
      ]);

    for (const s of [listSettled, countsSettled, blocksSettled, settingsSettled, sentSettled]) {
      if (s.status === "rejected" && isBakeError(s.reason)) {
        throw s.reason;
      }
    }

    if (listSettled.status === "rejected") {
      return emptyInbox(askReadError(listSettled.reason));
    }

    const mappedList = (listSettled.value.questions ?? []).map(mapQuestionItem);
    const counts =
      countsSettled.status === "fulfilled" ? mapCounts(countsSettled.value.counts) : emptyCounts();
    const blocks =
      blocksSettled.status === "fulfilled"
        ? (blocksSettled.value.blocks ?? []).map(mapSenderBlockItem)
        : [];
    const settings =
      settingsSettled.status === "fulfilled"
        ? mapSettings(settingsSettled.value.settings, isMinor)
        : emptySettings(isMinor);
    const sentQuestions =
      folder === "sent"
        ? mappedList
        : sentSettled.status === "fulfilled" && sentSettled.value
          ? (sentSettled.value.questions ?? []).map(mapQuestionItem)
          : [];

    runtimeState.unreadCount = counts.unread;
    runtimeState.boxOpen = settings.boxOpen;
    runtimeState.boxAudience = settings.audience;

    return {
      folder,
      counts,
      questions: folder === "sent" ? [] : mappedList,
      sentQuestions,
      blocks,
      settings,
      minorNotice: minorSafetyNotice(isMinor),
      error: "",
    };
  } catch (error) {
    return emptyInbox(askReadError(error));
  }
}

/** Loads active compliment poll round, flame summary, flames list, and weekly ranking. */
export async function askLoadPolls(
  _args: [number, boolean] | [number] | [],
  store: Store,
): Promise<{
  round: AskPollRoundItem;
  total: number;
  unseen: number;
  thisWeek: number;
  flames: AskFlameItem[];
  top: AskTopFlameItem[];
  myCount: number;
  error: string;
}> {
  const empty = (error = "") => ({
    round: emptyPollRound(error),
    total: 0,
    unseen: 0,
    thisWeek: 0,
    flames: [] as AskFlameItem[],
    top: [] as AskTopFlameItem[],
    myCount: 0,
    error,
  });

  try {
    syncRuntimeAccount(store);
    const ctx = activeAuthContext(store);
    if (!ctx) return empty("ログインが必要です。");

    const [roundSettled, summarySettled, flamesSettled, topSettled] = await Promise.allSettled([
      callAuthedUnary(store, ComplimentService.method.getRound, {}),
      callAuthedUnary(store, ComplimentService.method.getFlameSummary, {}),
      callAuthedUnary(store, ComplimentService.method.listFlames, {
        page: { limit: 30, cursor: "" },
      }),
      callAuthedUnary(store, ComplimentService.method.getTopFlames, {}),
    ]);

    for (const s of [roundSettled, summarySettled, flamesSettled, topSettled]) {
      if (s.status === "rejected" && isBakeError(s.reason)) throw s.reason;
    }

    const round =
      roundSettled.status === "fulfilled"
        ? mapPollRound(roundSettled.value.round)
        : emptyPollRound(askReadError(roundSettled.reason));
    const summary =
      summarySettled.status === "fulfilled" ? summarySettled.value.summary : undefined;
    const flames =
      flamesSettled.status === "fulfilled"
        ? (flamesSettled.value.flames ?? []).map(mapFlameItem)
        : [];
    const topRes = topSettled.status === "fulfilled" ? topSettled.value : undefined;

    runtimeState.unseenFlames = safeInt(summary?.unseen);

    return {
      round,
      total: safeInt(summary?.total),
      unseen: safeInt(summary?.unseen),
      thisWeek: safeInt(summary?.thisWeek),
      flames,
      top: (topRes?.entries ?? []).map(mapTopFlameEntry),
      myCount: safeInt(topRes?.myCount),
      error: "",
    };
  } catch (error) {
    return empty(askReadError(error));
  }
}

/** Loads a question, prompt (`prompt:<id>`), or flame (`flame:<id>`) detail view for `/ask/:id`. */
export async function askLoadDetail(
  args: [string, number, boolean] | [string, boolean] | [string],
  store: Store,
): Promise<AskDetailResult> {
  const rawId = (args[0] ?? "").trim();
  const isMinor = typeof args[2] === "boolean" ? args[2] : args[1] === true;

  const emptyDetail = (kind: string, id: string, error = ""): AskDetailResult => ({
    found: false,
    kind,
    itemId: id,
    isOwner: false,
    reportedInSession: false,
    blockedInSession: false,
    question: emptyQuestionItem(),
    comments: [],
    prompt: emptyPromptItem(),
    promptResponses: [],
    myPromptResponseText: "",
    flame: emptyFlameItem(),
    minorNotice: minorSafetyNotice(isMinor),
    error,
  });

  if (!rawId) {
    return emptyDetail("question", "", "IDが指定されていません。");
  }

  try {
    syncRuntimeAccount(store);
    const ctx = activeAuthContext(store);
    if (!ctx) return emptyDetail("question", rawId, "ログインが必要です。");

    if (rawId.startsWith("prompt:")) {
      const promptId = rawId.slice("prompt:".length).trim();
      if (!promptId) return emptyDetail("prompt", rawId, "お題IDが指定されていません。");
      const res = await callAuthedUnary(store, PromptService.method.getPrompt, { promptId });
      if (!res.prompt) {
        return emptyDetail("prompt", promptId, "お題が見つかりませんでした。");
      }
      const prompt = mapPromptItem(res.prompt, ctx.accountId);
      const isOwner = prompt.isMine;
      let responses = (res.responses ?? []).map(mapPromptResponseItem);

      if (isOwner) {
        const ownerRes = await callAuthedUnary(store, PromptService.method.listPromptResponses, {
          promptId,
          filter: ResponseFilter.RECEIVED,
          page: { limit: 50, cursor: "" },
        }).catch((err) => {
          if (isBakeError(err)) throw err;
          return undefined;
        });
        if (ownerRes?.responses) {
          responses = ownerRes.responses.map(mapPromptResponseItem);
        }
      }

      return {
        found: true,
        kind: "prompt",
        itemId: promptId,
        isOwner,
        reportedInSession: runtimeState.reportedQuestionIds.has(promptId),
        blockedInSession: runtimeState.blockedQuestionIds.has(promptId),
        question: emptyQuestionItem(),
        comments: [],
        prompt,
        promptResponses: responses,
        myPromptResponseText: res.myResponse?.text ?? "",
        flame: emptyFlameItem(),
        minorNotice: minorSafetyNotice(isMinor),
        error: "",
      };
    }

    if (rawId.startsWith("flame:")) {
      const flameId = rawId.slice("flame:".length).trim();
      if (!flameId) return emptyDetail("flame", rawId, "ほめことばIDが指定されていません。");
      const listRes = await callAuthedUnary(store, ComplimentService.method.listFlames, {
        page: { limit: 100, cursor: "" },
      });
      const match = (listRes.flames ?? []).find((f) => f.id === flameId);
      if (!match) {
        return emptyDetail("flame", flameId, "ほめことばが見つかりませんでした。");
      }
      return {
        found: true,
        kind: "flame",
        itemId: flameId,
        isOwner: true,
        reportedInSession: false,
        blockedInSession: runtimeState.blockedQuestionIds.has(flameId),
        question: emptyQuestionItem(),
        comments: [],
        prompt: emptyPromptItem(),
        promptResponses: [],
        myPromptResponseText: "",
        flame: mapFlameItem(match),
        minorNotice: minorSafetyNotice(isMinor),
        error: "",
      };
    }

    const questionId = rawId.startsWith("q:") ? rawId.slice(2).trim() : rawId;
    const res = await callAuthedUnary(store, QuestionBoxService.method.getQuestion, {
      questionId,
    });
    if (!res.question) {
      return emptyDetail("question", questionId, "質問が見つかりませんでした。");
    }

    const question = mapQuestionItem(res.question);
    const isOwner = Boolean(question.ownerId && question.ownerId === ctx.accountId);
    let comments: AskCommentItem[] = [];

    if (question.hasAnswer) {
      const commentsRes = await callAuthedUnary(store, CommentService.method.listComments, {
        subject: { type: SubjectType.QUESTION, id: questionId },
        sort: CommentSort.TOP,
        page: { limit: 30, cursor: "" },
      }).catch((err) => {
        if (isBakeError(err)) throw err;
        return undefined;
      });
      if (commentsRes?.comments) {
        comments = commentsRes.comments.map(mapCommentItem);
      }
    }

    return {
      found: true,
      kind: "question",
      itemId: questionId,
      isOwner,
      reportedInSession: runtimeState.reportedQuestionIds.has(questionId),
      blockedInSession: runtimeState.blockedQuestionIds.has(questionId),
      question,
      comments,
      prompt: emptyPromptItem(),
      promptResponses: [],
      myPromptResponseText: "",
      flame: emptyFlameItem(),
      minorNotice: minorSafetyNotice(isMinor),
      error: "",
    };
  } catch (error) {
    return emptyDetail("question", rawId, askReadError(error));
  }
}

/** Submits a question to a user's question box, enforcing length and minor safety rules. */
export async function askSubmitQuestion(
  args:
    | [string, string, string, boolean, boolean, string]
    | [string, string, string, boolean, boolean]
    | [string, string, string, boolean],
  store: Store,
): Promise<AskActionResult> {
  const recipient = (args[0] ?? "").trim().replace(/^@+/, "");
  const rawText = (args[1] ?? "").trim();
  const category = (args[2] ?? "general").trim();
  const anonymous = args[3] !== false;
  const isMinor = args[4] === true;
  const boxAudienceHint = (args[5] ?? "").trim().toLowerCase();

  if (!recipient) {
    return failAction("質問を送る相手のハンドルまたはIDを入力してください。");
  }
  if (!rawText) {
    return failAction("質問内容を入力してください。");
  }
  const minorTextErr = enforceMinorTextSafety(rawText, isMinor);
  if (minorTextErr) {
    return failAction(minorTextErr);
  }
  const minorAnonErr = enforceMinorQuestionSafety(isMinor, anonymous, boxAudienceHint);
  if (minorAnonErr) {
    return failAction(minorAnonErr);
  }

  const finalText = formatQuestionWithCategory(rawText, category);
  if (charCount(finalText) > ASK_QUESTION_MAX) {
    return failAction(`質問は${ASK_QUESTION_MAX}文字以内で入力してください。`);
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, QuestionBoxService.method.askQuestion, {
      user: recipient,
      text: finalText,
      signed: !anonymous,
      imageAssetId: "",
    });
    const qId = res.question?.id ?? "";
    return okAction(
      anonymous ? "匿名で質問を送りました！" : "名前つきで質問を送りました！",
      qId,
      "sent",
    );
  } catch (error) {
    return failAction(askActionError(error).error);
  }
}

/** Sends a compliment poll vote (`ComplimentService.vote`) or a compliment question (`AskQuestion`). */
export async function askSubmitCompliment(
  args:
    | [string, string, string, boolean, boolean, string]
    | [string, string, string, boolean, boolean]
    | [string, string],
  store: Store,
): Promise<AskActionResult> {
  // Overload A (2-arg poll vote): [pollId, userId]
  if (args.length === 2) {
    const pollId = (args[0] ?? "").trim();
    const userId = (args[1] ?? "").trim();
    if (!pollId || !userId) {
      return failAction("投票対象が指定されていません。");
    }
    try {
      syncRuntimeAccount(store);
      const res = await callAuthedUnary(store, ComplimentService.method.vote, {
        pollId,
        userId,
      });
      return okAction(
        "ほめことば🔥を送りました！",
        res.round?.id ?? pollId,
        res.round?.state === RoundState.COOLDOWN ? "cooldown" : "voted",
      );
    } catch (error) {
      return failAction(askActionError(error).error);
    }
  }

  // Overload B (compliment note via QuestionBoxService): [recipient, text, modeOrCat, anonymous, isMinor, audienceHint]
  const recipient = (args[0] ?? "").trim().replace(/^@+/, "");
  const rawText = (args[1] ?? "").trim();
  const anonymous = args[3] !== false;
  const isMinor = args[4] === true;
  const audienceHint = (args[5] ?? "").trim().toLowerCase();

  if (!recipient) {
    return failAction("ほめことばを送る相手のハンドルを入力してください。");
  }
  if (!rawText) {
    return failAction("ほめことばのメッセージを入力してください。");
  }
  const minorTextErr = enforceMinorTextSafety(rawText, isMinor);
  if (minorTextErr) {
    return failAction(minorTextErr);
  }
  const minorAnonErr = enforceMinorQuestionSafety(isMinor, anonymous, audienceHint);
  if (minorAnonErr) {
    return failAction(minorAnonErr);
  }

  const finalText = formatQuestionWithCategory(rawText, "compliment");
  if (charCount(finalText) > ASK_QUESTION_MAX) {
    return failAction(`ほめことばは${ASK_QUESTION_MAX}文字以内で入力してください。`);
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, QuestionBoxService.method.askQuestion, {
      user: recipient,
      text: finalText,
      signed: !anonymous,
      imageAssetId: "",
    });
    return okAction("ほめことばを送りました！", res.question?.id ?? "", "compliment_sent");
  } catch (error) {
    return failAction(askActionError(error).error);
  }
}

/** Casts a vote in the active compliment poll round. */
export async function askVotePoll(
  args: [string, string],
  store: Store,
): Promise<AskPollActionResult> {
  const pollId = (args[0] ?? "").trim();
  const userId = (args[1] ?? "").trim();
  if (!pollId || !userId) {
    return {
      ok: false,
      round: emptyPollRound(),
      message: "",
      error: "投票するともだちを選んでください。",
    };
  }
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, ComplimentService.method.vote, { pollId, userId });
    const round = mapPollRound(res.round);
    const msg =
      round.state === "cooldown" && round.rewardCoins > 0
        ? `ラウンド完了！🪙 +${round.rewardCoins}コイン獲得しました！`
        : "ほめことば🔥を送りました！";
    return { ok: true, round, message: msg, error: "" };
  } catch (error) {
    return { ok: false, round: emptyPollRound(), message: "", error: askActionError(error).error };
  }
}

/** Skips the current compliment poll without voting. */
export async function askSkipPoll(args: [string], store: Store): Promise<AskPollActionResult> {
  const pollId = (args[0] ?? "").trim();
  if (!pollId) {
    return {
      ok: false,
      round: emptyPollRound(),
      message: "",
      error: "投票IDが指定されていません。",
    };
  }
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, ComplimentService.method.skipPoll, { pollId });
    return {
      ok: true,
      round: mapPollRound(res.round),
      message: "この質問をスキップしました。",
      error: "",
    };
  } catch (error) {
    return { ok: false, round: emptyPollRound(), message: "", error: askActionError(error).error };
  }
}

/** Shuffles the 4 friend choices for the current compliment poll. */
export async function askShufflePoll(args: [string], store: Store): Promise<AskPollActionResult> {
  const pollId = (args[0] ?? "").trim();
  if (!pollId) {
    return {
      ok: false,
      round: emptyPollRound(),
      message: "",
      error: "投票IDが指定されていません。",
    };
  }
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, ComplimentService.method.shufflePoll, { pollId });
    return {
      ok: true,
      round: mapPollRound(res.round),
      message: "選択肢をシャッフルしました。",
      error: "",
    };
  } catch (error) {
    return { ok: false, round: emptyPollRound(), message: "", error: askActionError(error).error };
  }
}

/** Purchases the next hint about a received compliment flame. */
export async function askBuyFlameHint(
  args: [string, number] | [string],
  store: Store,
): Promise<AskHintBuyResult> {
  const flameId = (args[0] ?? "").trim();
  const nowMs = typeof args[1] === "number" && Number.isFinite(args[1]) ? Math.floor(args[1]) : 0;
  if (!flameId) {
    return {
      ok: false,
      flame: emptyFlameItem(),
      hintText: "",
      coinsSpent: 0,
      error: "ほめことばIDが指定されていません。",
    };
  }

  try {
    syncRuntimeAccount(store);
    runtimeState.hintSeq += 1;
    const idempotencyKey = `ask-hint-${flameId}-${nowMs}-${runtimeState.hintSeq}`;
    const res = await callAuthedUnary(store, ComplimentService.method.buyHint, {
      flameId,
      idempotencyKey,
    });
    const flame = res.flame ? mapFlameItem(res.flame) : emptyFlameItem();
    const hintText = res.hint ? mapFlameHint(res.hint).text : "";
    return {
      ok: true,
      flame,
      hintText,
      coinsSpent: safeInt(res.coinsSpent),
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      flame: emptyFlameItem(),
      hintText: "",
      coinsSpent: 0,
      error: askActionError(error).error,
    };
  }
}

/** Marks received flames as seen. */
export async function askMarkFlamesSeen(
  args: [boolean] | [],
  store: Store,
): Promise<AskActionResult> {
  const all = args[0] !== false;
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, ComplimentService.method.markFlamesSeen, {
      flameIds: [],
      all,
    });
    runtimeState.unseenFlames = safeInt(res.unseen);
    return okAction("新着🔥を確認済みにしました。", "", "seen");
  } catch (error) {
    return failAction(askActionError(error).error);
  }
}

/** Answers an inbox question or edits an existing answer, respecting minor safety rules. */
export async function askAnswerQuestion(
  args: [string, string, string, boolean, boolean] | [string, string, string, boolean],
  store: Store,
): Promise<AskActionResult> {
  const questionId = (args[0] ?? "").trim();
  const text = (args[1] ?? "").trim();
  const audienceKey = (args[2] ?? "friends").trim().toLowerCase();
  const isEdit = args[3] === true;
  const isMinor = args[4] === true;

  if (!questionId) {
    return failAction("質問IDが指定されていません。");
  }
  if (!text) {
    return failAction("回答を入力してください。");
  }
  if (charCount(text) > ASK_ANSWER_MAX) {
    return failAction(`回答は${ASK_ANSWER_MAX}文字以内で入力してください。`);
  }
  const minorTextErr = enforceMinorTextSafety(text, isMinor);
  if (minorTextErr) {
    return failAction(minorTextErr);
  }
  const minorAudErr = enforceMinorAnswerSafety(isMinor, audienceKey);
  if (minorAudErr) {
    return failAction(minorAudErr);
  }

  try {
    syncRuntimeAccount(store);
    const audience = parseAnswerAudience(audienceKey, isMinor);
    if (isEdit) {
      await callAuthedUnary(store, QuestionBoxService.method.updateAnswer, {
        questionId,
        text,
        audience,
      });
      return okAction("回答を更新しました！", questionId, "updated");
    }
    await callAuthedUnary(store, QuestionBoxService.method.answerQuestion, {
      questionId,
      text,
      imageAssetId: "",
      stampId: "",
      audience,
    });
    return okAction("質問に回答しました！", questionId, "answered");
  } catch (error) {
    return failAction(askActionError(error).error, questionId);
  }
}

/** Deletes the owner's answer (returning the question to inbox). */
export async function askDeleteAnswer(args: [string], store: Store): Promise<AskActionResult> {
  const questionId = (args[0] ?? "").trim();
  if (!questionId) {
    return failAction("質問IDが指定されていません。");
  }
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, QuestionBoxService.method.deleteAnswer, { questionId });
    return okAction("回答を取り消しました。", questionId, "unanswered");
  } catch (error) {
    return failAction(askActionError(error).error, questionId);
  }
}

/** Performs question queue moderation: archive, unarchive, release, delete, withdraw, or block_sender. */
export async function askModerateQuestion(
  args: [string, string] | [string, string, string],
  store: Store,
): Promise<AskActionResult> {
  const action = (args[0] ?? "").trim().toLowerCase();
  const targetId = (args[1] ?? "").trim();
  if (!targetId) {
    return failAction("対象のIDが指定されていません。");
  }

  try {
    syncRuntimeAccount(store);
    if (action === "archive") {
      await callAuthedUnary(store, QuestionBoxService.method.moveQuestion, {
        questionId: targetId,
        folder: QuestionFolder.ARCHIVED,
      });
      return okAction("質問をアーカイブしました。", targetId, "archived");
    }
    if (action === "unarchive" || action === "release") {
      await callAuthedUnary(store, QuestionBoxService.method.moveQuestion, {
        questionId: targetId,
        folder: QuestionFolder.INBOX,
      });
      return okAction(
        action === "release" ? "フィルターから受信箱へ移しました。" : "受信箱へ戻しました。",
        targetId,
        "inbox",
      );
    }
    if (action === "delete") {
      await callAuthedUnary(store, QuestionBoxService.method.deleteQuestion, {
        questionId: targetId,
      });
      return okAction("質問を削除しました。", targetId, "deleted");
    }
    if (action === "withdraw") {
      await callAuthedUnary(store, QuestionBoxService.method.withdrawQuestion, {
        questionId: targetId,
      });
      return okAction("送信した質問を取り消しました。", targetId, "withdrawn");
    }
    if (action === "block_sender" || action === "block") {
      await callAuthedUnary(store, QuestionBoxService.method.blockSender, {
        target: { case: "questionId", value: targetId },
      });
      runtimeState.blockedQuestionIds.add(targetId);
      return okAction(
        "この送り主をブロックしました（相手には通知されません）。",
        targetId,
        "blocked",
      );
    }
    if (action === "block_flame") {
      await callAuthedUnary(store, QuestionBoxService.method.blockSender, {
        target: { case: "flameId", value: targetId },
      });
      runtimeState.blockedQuestionIds.add(targetId);
      return okAction("このほめことばの送り主をブロックしました。", targetId, "blocked");
    }
    if (action === "block_response") {
      await callAuthedUnary(store, QuestionBoxService.method.blockSender, {
        target: { case: "promptResponseId", value: targetId },
      });
      runtimeState.blockedQuestionIds.add(targetId);
      return okAction("この回答の送り主をブロックしました。", targetId, "blocked");
    }

    return failAction("未対応の操作です。");
  } catch (error) {
    return failAction(askActionError(error).error, targetId);
  }
}

/** Marks inbox questions as read (`all=true` or comma-separated IDs). */
export async function askMarkRead(
  args: [string, boolean] | [boolean] | [],
  store: Store,
): Promise<AskActionResult> {
  const idsCsv = typeof args[0] === "string" ? args[0] : "";
  const all = typeof args[1] === "boolean" ? args[1] : args[0] === true;
  const questionIds = idsCsv
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 100);

  if (!all && questionIds.length === 0) {
    return okAction("未読の質問はありません。", "", "noop");
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, QuestionBoxService.method.markQuestionsRead, {
      questionIds,
      all,
    });
    runtimeState.unreadCount = safeInt(res.counts?.unread);
    return okAction("すべて既読にしました。", "", "read");
  } catch (error) {
    return failAction(askActionError(error).error);
  }
}

/** Updates question box, anonymous/signed permissions, muted words, and poll preferences. */
export async function askUpdateSettings(
  args: [boolean, string, string, boolean, boolean, string, boolean, boolean, boolean],
  store: Store,
): Promise<AskActionResult> {
  const boxOpen = Boolean(args[0]);
  const audienceKey = (args[1] ?? "friends").trim().toLowerCase();
  const boxPrompt = (args[2] ?? "").trim();
  const allowSigned = Boolean(args[3]);
  const allowImages = Boolean(args[4]);
  const mutedWordsCsv = args[5] ?? "";
  const inPolls = Boolean(args[6]);
  const allowHints = Boolean(args[7]);
  const isMinor = args[8] === true;

  const minorErr = enforceMinorSettingsSafety(isMinor, audienceKey, allowImages);
  if (minorErr) {
    return failAction(minorErr);
  }
  if (charCount(boxPrompt) > ASK_BOX_PROMPT_MAX) {
    return failAction(`ひとことは${ASK_BOX_PROMPT_MAX}文字以内で入力してください。`);
  }

  const words = mutedWordsCsv
    .split(/[,、\n]/)
    .map((w) => w.trim())
    .filter(Boolean);
  if (words.length > ASK_MUTED_WORDS_MAX) {
    return failAction(`NGワードは${ASK_MUTED_WORDS_MAX}個以内で指定してください。`);
  }
  for (const w of words) {
    if (charCount(w) > ASK_MUTED_WORD_LEN_MAX) {
      return failAction(`NGワードは1つあたり${ASK_MUTED_WORD_LEN_MAX}文字以内にしてください。`);
    }
  }

  try {
    syncRuntimeAccount(store);
    const payload: MessageInitShape<typeof UpdateSettingsRequestSchema> = {
      boxOpen,
      audience: parseAskerAudience(audienceKey),
      boxPrompt,
      allowSigned,
      allowImages: isMinor ? false : allowImages,
      mutedWords: { words },
      inPolls,
      allowHints,
    };
    const res = await callAuthedUnary(store, QuestionBoxService.method.updateSettings, payload);
    const saved = mapSettings(res.settings, isMinor);
    runtimeState.boxOpen = saved.boxOpen;
    runtimeState.boxAudience = saved.audience;
    runtimeState.mutedWords = words;
    return okAction("質問箱・モデレーション設定を保存しました。", "", "saved");
  } catch (error) {
    return failAction(askActionError(error).error);
  }
}

/** Removes a sender block by block ID. */
export async function askUnblockSender(args: [string], store: Store): Promise<AskActionResult> {
  const blockId = (args[0] ?? "").trim();
  if (!blockId) {
    return failAction("解除するブロックIDが指定されていません。");
  }
  try {
    syncRuntimeAccount(store);
    await callAuthedUnary(store, QuestionBoxService.method.unblockSender, { blockId });
    return okAction("送り主のブロックを解除しました。", blockId, "unblocked");
  } catch (error) {
    return failAction(askActionError(error).error, blockId);
  }
}

/** Creates a daily prompt for friends (`PromptService.createPrompt`). */
export async function askCreatePrompt(
  args: [string, string, number, boolean] | [string, string, number],
  store: Store,
): Promise<AskActionResult> {
  const text = (args[0] ?? "").trim();
  const emoji = (args[1] ?? "💭").trim() || "💭";
  const rawDur = safeInt(args[2]);
  const durationSeconds = rawDur > 0 ? rawDur : 86400;
  const isMinor = args[3] === true;

  if (!text) {
    return failAction("お題の内容を入力してください。");
  }
  if (charCount(text) > ASK_PROMPT_MAX) {
    return failAction(`お題は${ASK_PROMPT_MAX}文字以内で入力してください。`);
  }
  const minorErr = enforceMinorTextSafety(text, isMinor);
  if (minorErr) {
    return failAction(minorErr);
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, PromptService.method.createPrompt, {
      text,
      emoji,
      durationSeconds,
    });
    return okAction("ともだちにお題を出しました！", res.prompt?.id ?? "", "created");
  } catch (error) {
    return failAction(askActionError(error).error);
  }
}

/** Responds to a friend's prompt (`PromptService.respondToPrompt`). */
export async function askRespondPrompt(
  args: [string, string, boolean, boolean] | [string, string, boolean],
  store: Store,
): Promise<AskActionResult> {
  const promptId = (args[0] ?? "").trim();
  const text = (args[1] ?? "").trim();
  const anonymous = args[2] !== false;
  const isMinor = args[3] === true;

  if (!promptId) {
    return failAction("お題IDが指定されていません。");
  }
  if (!text) {
    return failAction("お題への回答を入力してください。");
  }
  if (charCount(text) > ASK_QUESTION_MAX) {
    return failAction(`回答は${ASK_QUESTION_MAX}文字以内で入力してください。`);
  }
  const minorErr = enforceMinorTextSafety(text, isMinor);
  if (minorErr) {
    return failAction(minorErr);
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, PromptService.method.respondToPrompt, {
      promptId,
      text,
      signed: !anonymous,
      imageAssetId: "",
    });
    return okAction("お題に回答を送りました！", res.response?.id ?? promptId, "responded");
  } catch (error) {
    return failAction(askActionError(error).error, promptId);
  }
}

/** Manages an owned prompt or prompt response (close, delete, publish, unpublish, release, delete_response). */
export async function askManagePrompt(
  args: [string, string, string, boolean] | [string, string],
  store: Store,
): Promise<AskActionResult> {
  const action = (args[0] ?? "").trim().toLowerCase();
  const targetId = (args[1] ?? "").trim();
  if (!targetId) {
    return failAction("対象のIDが指定されていません。");
  }

  try {
    syncRuntimeAccount(store);
    if (action === "close") {
      await callAuthedUnary(store, PromptService.method.closePrompt, { promptId: targetId });
      return okAction("お題を締め切りました。", targetId, "closed");
    }
    if (action === "delete") {
      await callAuthedUnary(store, PromptService.method.deletePrompt, { promptId: targetId });
      return okAction("お題を削除しました。", targetId, "deleted");
    }
    if (action === "publish" || action === "unpublish") {
      const published = action === "publish";
      await callAuthedUnary(store, PromptService.method.setResponsePublished, {
        responseId: targetId,
        published,
      });
      return okAction(
        published ? "回答を公開しました！" : "回答の公開を取り消しました。",
        targetId,
        published ? "published" : "unpublished",
      );
    }
    if (action === "release") {
      await callAuthedUnary(store, PromptService.method.releaseResponse, { responseId: targetId });
      return okAction("フィルターから受け取りました。", targetId, "released");
    }
    if (action === "delete_response") {
      await callAuthedUnary(store, PromptService.method.deleteResponse, { responseId: targetId });
      return okAction("お題の回答を削除しました。", targetId, "deleted_response");
    }
    return failAction("未対応の操作です。");
  } catch (error) {
    return failAction(askActionError(error).error, targetId);
  }
}

/** Submits a safety report against a question (`SUBJECT_TYPE_QUESTION`). */
export async function askReportItem(
  args: [string, string, string],
  store: Store,
): Promise<AskActionResult> {
  const questionId = (args[0] ?? "").trim();
  const category = (args[1] ?? "spam").trim();
  const text = (args[2] ?? "").trim();

  if (!questionId) {
    return failAction("通報対象の質問IDが指定されていません。");
  }
  if (charCount(text) > ASK_ANSWER_MAX) {
    return failAction(`通報の詳細は${ASK_ANSWER_MAX}文字以内で入力してください。`);
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, ReportService.method.createReport, {
      subject: { type: SubjectType.QUESTION, id: questionId },
      category: parseReportCategory(category),
      text,
    });
    runtimeState.reportedQuestionIds.add(questionId);
    return okAction(
      "通報を受け付けました。運営チームが確認します。",
      res.report?.id ?? questionId,
      "reported",
    );
  } catch (error) {
    return failAction(askActionError(error).error, questionId);
  }
}

/** Posts a comment on an answered Q&A item. */
export async function askPostComment(
  args: [string, string, boolean] | [string, string],
  store: Store,
): Promise<AskActionResult> {
  const questionId = (args[0] ?? "").trim();
  const text = (args[1] ?? "").trim();
  const isMinor = args[2] === true;

  if (!questionId) {
    return failAction("質問IDが指定されていません。");
  }
  if (!text) {
    return failAction("コメントを入力してください。");
  }
  if (charCount(text) > ASK_ANSWER_MAX) {
    return failAction(`コメントは${ASK_ANSWER_MAX}文字以内で入力してください。`);
  }
  const minorErr = enforceMinorTextSafety(text, isMinor);
  if (minorErr) {
    return failAction(minorErr);
  }

  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, CommentService.method.createComment, {
      subject: { type: SubjectType.QUESTION, id: questionId },
      parentId: "",
      text,
      stampId: "",
      imageAssetId: "",
      channelId: "",
    });
    return okAction("コメントを投稿しました！", res.comment?.id ?? "", "commented");
  } catch (error) {
    return failAction(askActionError(error).error, questionId);
  }
}

/** Staff moderation inspection via `AskModerationService` (`question`, `prompt_response`, or `flame`). */
export async function askInspectItem(
  args: [string, string],
  store: Store,
): Promise<AskInspectResult> {
  const kind = (args[0] ?? "question").trim().toLowerCase();
  const targetId = (args[1] ?? "").trim();

  const emptyInspect = (error: string): AskInspectResult => ({
    ok: false,
    senderHandle: "",
    senderName: "",
    recipientHandle: "",
    signed: false,
    dropped: false,
    senderBanned: false,
    preview: "",
    error,
  });

  if (!targetId) {
    return emptyInspect("検査対象のIDが指定されていません。");
  }

  const fromRecord = (rec: SenderRecord | undefined, preview: string): AskInspectResult => ({
    ok: true,
    senderHandle: rec?.sender?.handle ?? "",
    senderName: rec?.sender?.displayName ?? "",
    recipientHandle: rec?.recipient?.handle ?? "",
    signed: Boolean(rec?.signed),
    dropped: Boolean(rec?.dropped),
    senderBanned: Boolean(rec?.senderBanned),
    preview,
    error: "",
  });

  try {
    syncRuntimeAccount(store);
    if (kind === "prompt_response") {
      const res = await callAuthedUnary(store, AskModerationService.method.inspectPromptResponse, {
        responseId: targetId,
      });
      return fromRecord(res.record, res.text ?? "");
    }
    if (kind === "flame") {
      const res = await callAuthedUnary(store, AskModerationService.method.inspectFlame, {
        flameId: targetId,
      });
      return fromRecord(res.record, localizedTextJa(res.question?.text));
    }
    const res = await callAuthedUnary(store, AskModerationService.method.inspectQuestion, {
      questionId: targetId,
    });
    return fromRecord(res.record, res.text ?? "");
  } catch (error) {
    return emptyInspect(askActionError(error).error);
  }
}

function mapPollBankEntry(e: PollQuestionEntry): AskPollBankItem {
  return {
    id: e.question?.id ?? "",
    textJa: e.question?.text?.ja ?? "",
    textEn: e.question?.text?.en ?? "",
    emoji: e.question?.emoji ?? "",
    enabled: Boolean(e.enabled),
    builtIn: Boolean(e.builtIn),
    useCount: safeInt(e.useCount),
  };
}

/** Loads the compliment poll question bank via `AskModerationService.listPollQuestions`. */
export async function askLoadPollBank(
  _args: [number] | [],
  store: Store,
): Promise<AskPollBankResult> {
  try {
    syncRuntimeAccount(store);
    const res = await callAuthedUnary(store, AskModerationService.method.listPollQuestions, {
      page: { limit: 50, cursor: "" },
    });
    return {
      questions: (res.questions ?? []).map(mapPollBankEntry),
      error: "",
    };
  } catch (error) {
    return { questions: [], error: askReadError(error) };
  }
}

/** Adds or toggles a poll bank question via `AskModerationService`. */
export async function askManagePollBank(
  args: [string, string, string, string, boolean],
  store: Store,
): Promise<AskActionResult> {
  const op = (args[0] ?? "").trim().toLowerCase();
  const questionId = (args[1] ?? "").trim();
  const textJa = (args[2] ?? "").trim();
  const textEn = (args[3] ?? "").trim();
  const flag = args[4] === true;

  try {
    syncRuntimeAccount(store);
    if (op === "add") {
      if (!textJa || !textEn) {
        return failAction("日本語と英語の両方の質問文を入力してください。");
      }
      const res = await callAuthedUnary(store, AskModerationService.method.addPollQuestion, {
        text: { ja: textJa, en: textEn },
        emoji: questionId || "✨",
      });
      return okAction("投票質問を追加しました。", res.question?.question?.id ?? "", "added");
    }
    if (op === "toggle") {
      if (!questionId) return failAction("質問IDが指定されていません。");
      await callAuthedUnary(store, AskModerationService.method.setPollQuestionEnabled, {
        questionId,
        enabled: flag,
      });
      return okAction(
        flag ? "質問を有効化しました。" : "質問を無効化しました。",
        questionId,
        flag ? "enabled" : "disabled",
      );
    }
    return failAction("未対応の操作です。");
  } catch (error) {
    return failAction(askActionError(error).error, questionId);
  }
}

export const askHandlers = {
  askLoadHome,
  askLoadBox,
  askLoadInbox,
  askLoadPolls,
  askLoadDetail,
  askSubmitQuestion,
  askSubmitCompliment,
  askVotePoll,
  askSkipPoll,
  askShufflePoll,
  askBuyFlameHint,
  askMarkFlamesSeen,
  askAnswerQuestion,
  askDeleteAnswer,
  askModerateQuestion,
  askMarkRead,
  askUpdateSettings,
  askUnblockSender,
  askCreatePrompt,
  askRespondPrompt,
  askManagePrompt,
  askReportItem,
  askPostComment,
  askInspectItem,
  askLoadPollBank,
  askManagePollBank,
} as const;
