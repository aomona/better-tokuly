import type { AccountLifecycle } from "#/seams/lifecycle";
import { hangUpAs } from "./calls/session";
import { useLive } from "./live";
import { clearOutbox } from "./outbox";

/**
 * What the account had on its way (a message that failed waits with
 * "retry"), who was typing to it and how far its conversations were read
 * are not the next one's. Its call ends with it, and the server hears that
 * it left, with its own API.
 */
export default {
  beforeLeave: hangUpAs,
  forget() {
    clearOutbox();
    useLive.getState().reset();
  },
} satisfies AccountLifecycle;
