import { useQueryClient } from "@tanstack/react-query";
import { rereadOnWelcome } from "@tokuly/core/query";
import { applyVideoEvent, VIDEO_REREAD_KEYS } from "@tokuly/core/video";
import { useEffect } from "react";
import { realtime } from "#/lib/realtime";
import { SaveSheetHost } from "./save-sheet";

/**
 * Runs while someone is signed in. A video changes on its own — processing
 * finishes, a scheduled video goes live — and the server says so over
 * realtime: the cached cards and the open watch screen follow. It also
 * hosts the app's one "save to…" sheet, which any video card can open.
 */
export default function VideoBackground() {
  const queryClient = useQueryClient();
  useEffect(() => {
    const client = realtime();
    // What changed while the connection was down was not announced.
    const offWelcome = rereadOnWelcome(queryClient, client, VIDEO_REREAD_KEYS);
    const off = client.onFrame((frame) => {
      if (frame.body.case === "video") applyVideoEvent(queryClient, frame.body.value.event);
    });
    client.start();
    return () => {
      offWelcome();
      off();
    };
  }, [queryClient]);
  return <SaveSheetHost />;
}
