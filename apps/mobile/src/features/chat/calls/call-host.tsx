import { toMillis } from "@tokuly/api";
import { ringsFor } from "@tokuly/core/chat";
import { useMe } from "#/features/session/store";
import { useLive } from "../live";
import { CallScreen } from "./call-screen";
import { IncomingCall } from "./incoming-call";
import { useCallSession } from "./session";

/**
 * Calls, wherever the person is in the app: the banner that rings for an
 * incoming call and the screen of the call they are in. Mounted once for the
 * signed-in app, by chat's background feature.
 */
export function CallHost() {
  const myId = useMe()?.user?.id ?? "";
  const calls = useLive((state) => state.calls);
  const active = useCallSession((state) => state.active);
  // One call rings at a time: the one that started first.
  const ringing = Object.values(calls)
    .filter((call) => ringsFor(call, myId) && call.id !== active?.callId)
    .sort((a, b) => toMillis(a.startedAt) - toMillis(b.startedAt))[0];
  return (
    <>
      {ringing && <IncomingCall key={ringing.id} call={ringing} myId={myId} />}
      {active && <CallScreen active={active} myId={myId} />}
    </>
  );
}
