import type { Store } from "../../app.contract.d.ts";
import { CLIENT_HEADER, CLIENT_VALUE } from "./config.ts";
import { isBakeError, toUserErrorMessage } from "./errors.ts";
import { getAuthGen } from "./rpc.ts";
import { getDefaultServerUrl } from "./session.ts";
import { getActiveAccount, getActiveServer, readVault } from "./vault.ts";

export interface UploadAppFileOptions {
  url: string;
  appFilePath: string;
  contentType: string;
  method?: "PUT" | "POST";
  useAuth?: boolean;
}

/** Uploads a file from `app:/...` without loading the payload into JS memory. */
export async function uploadAppFile(
  options: UploadAppFileOptions,
  store: Store,
): Promise<{ ok: boolean; status: number; error: string }> {
  const gen = getAuthGen();
  const headers: Record<string, string> = {
    "content-type": options.contentType,
    [CLIENT_HEADER]: CLIENT_VALUE,
  };
  if (options.useAuth) {
    const vault = readVault(store);
    const serverUrl = getActiveServer(vault, getDefaultServerUrl());
    const active = getActiveAccount(vault, serverUrl);
    if (active) {
      headers.authorization = `Bearer ${active.token}`;
    }
  }

  try {
    const res = await fetch(options.url, {
      method: options.method ?? "PUT",
      headers,
      redirect: "error",
      exactBodyFrom: options.appFilePath,
    } as RequestInit);
    if (gen !== getAuthGen()) {
      return { ok: false, status: 0, error: "セッションが切り替わりました。" };
    }
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: `アップロードに失敗しました (${res.status})`,
      };
    }
    return { ok: true, status: res.status, error: "" };
  } catch (error) {
    if (isBakeError(error)) throw error;
    return { ok: false, status: 0, error: toUserErrorMessage(error) };
  }
}
