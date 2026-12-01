import type { Answer } from "./app.contract.d.ts";
import { dispatchAnswer } from "./src/data/registry.ts";
import { setDefaultServerUrl } from "./src/data/session.ts";

export const DEFAULT_SERVER_URL = import.meta.env.TOKULY_URL ?? "http://127.0.0.1:8787";
export const APNS_ENV = import.meta.env.TOKULY_APNS_ENV ?? "development";

setDefaultServerUrl(DEFAULT_SERVER_URL);

export const grants = [
  "net.fetch https:",
  "net.fetch http:",
  "net.websocket wss:",
  "net.websocket ws:",
  "secret.keep tokuly_vault",
  "fs.read app:/data/",
  "fs.write app:/data/",
  "sqlite.open app:/data/tokuly.db",
].join("\n");

export const answer: Answer = (source, args, store, storage, native) =>
  dispatchAnswer(source, args, store, storage, native);
