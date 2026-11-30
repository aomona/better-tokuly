import { CallHost } from "./calls/call-host";
import { useChatSync } from "./sync";

/** Runs while someone is signed in, on every screen: chat stays live, and calls ring and go on. */
export default function ChatBackground() {
  useChatSync();
  return <CallHost />;
}
