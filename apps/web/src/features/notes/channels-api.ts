import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { notes } from "@tokuly/api";
import { channelQueries, refreshChannel } from "@tokuly/core/notes";
import { api } from "#/lib/api";

/** Channels on the web: the keys, queries and rules are `@tokuly/core/notes`. */
export {
  CHANNEL_COLORS,
  CHANNEL_DESCRIPTION_MAX,
  CHANNEL_NAME_MAX,
  type ChannelTab,
  type ChannelTimelinePage,
  channelKeys,
  storeChannel,
} from "@tokuly/core/notes";

export const channelClient = () => api().service(notes.NoteChannelService);

export function useChannels(
  tab: Parameters<typeof channelQueries.list>[1],
  query: string,
  enabled = true,
) {
  return useInfiniteQuery({ ...channelQueries.list(channelClient, tab, query), enabled });
}

export function useChannel(channelId: string) {
  return useQuery(channelQueries.channel(channelClient, channelId));
}

export function useChannelTimeline(channelId: string) {
  return useInfiniteQuery(channelQueries.timeline(channelClient, channelId));
}

export function useChannelModerators(channelId: string, enabled = true) {
  return useQuery({ ...channelQueries.moderators(channelClient, channelId), enabled });
}

/** After a moderator action: the channel (pins, counts) and its notes load again. */
export function useRefreshChannel(channelId: string) {
  const queryClient = useQueryClient();
  return () => refreshChannel(queryClient, channelId);
}
