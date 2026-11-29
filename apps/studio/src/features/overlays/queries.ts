import { useQuery } from "@tanstack/react-query";
import { liveKeys } from "@tokuly/core/live";
import { overlayClient } from "#/lib/api";

/** A channel's OBS widgets. The answers carry their secret URLs: not kept once the screen is left. */
export function useOverlays(channelId: string) {
  return useQuery({
    queryKey: liveKeys.overlays(channelId),
    queryFn: async () => (await overlayClient().listOverlays({ channelId })).overlays,
    gcTime: 0,
  });
}

/** The styles a widget can start from; they change only with the server. */
export function useOverlayPresets() {
  return useQuery({
    queryKey: liveKeys.presets,
    queryFn: async () => (await overlayClient().listOverlayPresets({})).presets,
    staleTime: Number.POSITIVE_INFINITY,
  });
}
