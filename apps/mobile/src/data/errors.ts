import { ERROR_HEADER } from "./config.ts";

export class RpcError extends Error {
  readonly code: string;
  readonly tokulyCode: string;
  readonly status: number;

  constructor(code: string, message: string, tokulyCode = "", status = 0) {
    super(message);
    this.name = "RpcError";
    this.code = code;
    this.tokulyCode = tokulyCode;
    this.status = status;
  }
}

/** Re-throws Exact build-time bake errors so static analysis sees the fallback branch cleanly. */
export function isBakeError(error: unknown): boolean {
  return Boolean(
    error && typeof error === "object" && (error as { code?: unknown }).code === "bake",
  );
}

const TOKULY_CODE_MESSAGES_JA: Record<string, string> = {
  INVALID_CREDENTIALS: "ユーザー名またはパスワードが正しくありません。",
  ACCOUNT_TOO_YOUNG: "13歳未満の方はご利用いただけません。",
  BIRTHDATE_INVALID: "有効な生年月日を入力してください。",
  BIRTHDATE_ALREADY_SET: "生年月日はすでに登録されています。",
  TOO_MANY_ACCOUNTS: "この端末に追加できるアカウント数の上限に達しています。",
  HANDLE_TAKEN: "このハンドルはすでに使われています。",
  EMAIL_TAKEN: "このメールアドレスはすでに使われています。",
  HANDLE_INVALID: "ハンドルの形式が正しくありません。",
  PASSWORD_TOO_SHORT: "パスワードは8文字以上にしてください。",
  INVALID_TOTP: "確認コードが正しくありません。",
  ACCOUNT_BANNED: "このアカウントは現在ご利用いただけません。",
  ACCOUNT_NOT_ON_DEVICE: "この端末上のセッションが見つかりません。もう一度ログインしてください。",
  RATE_LIMITED: "リクエストが多すぎます。しばらくしてからやり直してください。",
  UNAUTHENTICATED: "セッションの有効期限が切れました。再ログインしてください。",
};

const CONNECT_CODE_MESSAGES_JA: Record<string, string> = {
  unauthenticated: "ログインが必要です。ユーザー名やパスワードを確認してください。",
  permission_denied: "この操作を行う権限がありません。",
  invalid_argument: "入力内容を確認してください。",
  already_exists: "すでに登録されています。",
  not_found: "対象が見つかりませんでした。",
  resource_exhausted: "リクエストが多すぎます。しばらく待ってから試してください。",
  unavailable: "サーバーに接続できません。時間をおいて再度お試しください。",
  deadline_exceeded: "接続がタイムアウトしました。",
};

/** Maps Connect/Tokuly errors and network faults to user-facing Japanese copy. */
export function toUserErrorMessage(error: unknown): string {
  if (error instanceof RpcError) {
    const mapped = error.tokulyCode ? TOKULY_CODE_MESSAGES_JA[error.tokulyCode] : undefined;
    if (mapped) {
      return mapped;
    }
    if (error.message.trim()) return error.message.trim();
    return CONNECT_CODE_MESSAGES_JA[error.code] ?? "サーバーとの通信中にエラーが発生しました。";
  }
  if (error instanceof Error) {
    const msg = error.message;
    if (/failed|network|timeout|refused|connect/i.test(msg)) {
      return "サーバーに接続できません。URLとネットワーク状態を確認してください。";
    }
    if (msg.trim()) return msg.trim();
  }
  return "予期しないエラーが発生しました。";
}

/** Parses an unsuccessful Connect-RPC HTTP response into an RpcError. */
export function decodeConnectError(status: number, headers: Headers, bodyText: string): RpcError {
  const headerCode = headers.get(ERROR_HEADER)?.trim() ?? "";
  let connectCode = status === 401 ? "unauthenticated" : "unknown";
  let serverMessage = "";
  let detailTokulyCode = "";

  if (bodyText.trim()) {
    try {
      const parsed = JSON.parse(bodyText) as {
        code?: unknown;
        message?: unknown;
        details?: Array<{ value?: unknown; debug?: { code?: unknown } }>;
      };
      if (typeof parsed.code === "string" && parsed.code) {
        connectCode = parsed.code;
      }
      if (typeof parsed.message === "string") {
        serverMessage = parsed.message;
      }
      if (Array.isArray(parsed.details)) {
        for (const d of parsed.details) {
          if (d?.debug && typeof d.debug.code === "string") {
            detailTokulyCode = d.debug.code;
            break;
          }
        }
      }
    } catch {
      // Plain text / non-JSON error body falls back to HTTP status mapping.
    }
  }

  const tokulyCode = headerCode || detailTokulyCode;
  const fallback =
    (tokulyCode && TOKULY_CODE_MESSAGES_JA[tokulyCode]) ??
    CONNECT_CODE_MESSAGES_JA[connectCode] ??
    `HTTP ${status}`;
  return new RpcError(connectCode, serverMessage || fallback, tokulyCode, status);
}
