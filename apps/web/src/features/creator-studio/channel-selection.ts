import { create } from "zustand";
import { useMyChannels } from "#/features/video";

const CHANNEL_KEY = "tokuly.studio.channel";
const PREVIOUS_LIVE_KEY = "tokuly.live.studio.channel";

function readSelection(): string {
  if (typeof window === "undefined") return "";
  try {
    // Keep the existing video choice, or the live choice for a creator who only used live.
    return (
      window.localStorage.getItem(CHANNEL_KEY) ??
      window.localStorage.getItem(PREVIOUS_LIVE_KEY) ??
      ""
    );
  } catch {
    return "";
  }
}

const useSelection = create<{ channelId: string }>(() => ({ channelId: readSelection() }));

/** Forget the last account's choice when it signs out. */
export function forgetStudioChannel(): void {
  useSelection.setState({ channelId: "" });
}

export function selectStudioChannel(channelId: string): void {
  useSelection.setState({ channelId });
  try {
    window.localStorage.setItem(CHANNEL_KEY, channelId);
  } catch {
    // If storage is unavailable, the choice still follows navigation for this visit.
  }
}

/** The channel the creator is working on, shared by all three formats. */
export function useStudioChannel() {
  const query = useMyChannels();
  const chosen = useSelection((state) => state.channelId);
  const channels = query.data?.channels ?? [];
  const channel = channels.find((entry) => entry.summary?.id === chosen) ?? channels[0];
  return { query, channels, channel, maxChannels: query.data?.maxChannels ?? 5 };
}
