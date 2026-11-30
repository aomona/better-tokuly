import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { Text, View } from "react-native";
import { DEBUG_PUSH } from "#/lib/config";
import { onCallPush } from "./ring";

/**
 * Only in a build with `DEBUG_PUSH`: rings call `call` the way a push to a
 * closed app would, over the app (JavaScript timers stop while an Android
 * app is in the background, so it cannot wait for the app to be left). The
 * emulator has no push service, so this is how the system's call screen,
 * answering and declining are checked there:
 * `adb shell am start -d 'tokuly://debug-ring?call=<id>&conversation=<id>&caller=<name>'`.
 */
export function DebugRingScreen() {
  const params = useLocalSearchParams<{
    call?: string;
    conversation?: string;
    caller?: string;
    video?: string;
  }>();
  useEffect(() => {
    if (!DEBUG_PUSH || !params.call) {
      router.replace("/");
      return;
    }
    void onCallPush(
      {
        call: "ring",
        title: params.caller ?? "",
        body: "",
        path: `/chat/${params.conversation ?? ""}`,
        channel_id: "chat",
        tag: params.call,
        sent_at: String(Math.floor(Date.now() / 1000)),
        data: JSON.stringify({
          call_id: params.call,
          conversation_id: params.conversation ?? "",
          video: params.video === "1",
        }),
      },
      Date.now(),
      false,
    );
  }, [params.call, params.conversation, params.caller, params.video]);
  return (
    <View testID="debug-ring" className="flex-1 items-center justify-center bg-bg p-6">
      <Text className="text-center text-base text-ink">Ringing {params.call}</Text>
    </View>
  );
}
