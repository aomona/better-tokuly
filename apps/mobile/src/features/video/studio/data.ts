import {
  type InfiniteData,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { common, video } from "@tokuly/api";
import { nextCursor } from "@tokuly/core/query";
import {
  FILTER_STATUS,
  patchVideoEverywhere,
  removeVideoEverywhere,
  type StudioFilter,
  videoKeys,
} from "@tokuly/core/video";
import { asAccount } from "#/features/session/as-account";
import { channelClient, videoClient } from "../data";

export { asAccount };

/** The signed-in person's channels (the main one first) and how many they may have. */
export function useMyChannels() {
  return useQuery({
    queryKey: videoKeys.myChannels,
    queryFn: () => channelClient().listMyChannels({}),
    staleTime: 60_000,
  });
}

/**
 * Which channel the studio works on. Kept in the query cache, which starts
 * over with every account switch: another account never opens on this
 * one's choice. Outside `videoKeys` so that no refresh of video data resets it.
 */
const CHOICE_KEY = ["video-studio-channel"] as const;

/** The channel the studio shows: the chosen one, else the main one. */
export function useStudioChannel() {
  const queryClient = useQueryClient();
  const query = useMyChannels();
  const { data: chosen } = useQuery({
    queryKey: CHOICE_KEY,
    queryFn: () => "",
    initialData: "",
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: Number.POSITIVE_INFINITY,
  });
  const channels = query.data?.channels ?? [];
  const channel = channels.find((candidate) => candidate.summary?.id === chosen) ?? channels[0];
  return {
    query,
    channels,
    channel,
    maxChannels: query.data?.maxChannels ?? 5,
    select: (channelId: string) => queryClient.setQueryData(CHOICE_KEY, channelId),
  };
}

/** Every video of a channel in `filter`'s state, newest first. */
export function useStudioVideos(channelId: string, filter: StudioFilter) {
  return useInfiniteQuery({
    queryKey: videoKeys.studioVideos(channelId, FILTER_STATUS[filter]),
    queryFn: ({ pageParam }) =>
      videoClient().listStudioVideos({
        channelId,
        status: FILTER_STATUS[filter],
        page: { limit: 30, cursor: pageParam },
      }),
    initialPageParam: "",
    getNextPageParam: nextCursor,
  });
}

/** The videos of the pages read so far. */
export function studioVideos(
  data: InfiniteData<{ videos: video.VideoSummary[] }> | undefined,
): video.VideoSummary[] {
  return data?.pages.flatMap((page) => page.videos) ?? [];
}

/**
 * What the studio does to a video, as the account that is signed in now. A
 * state change moves the video between the filtered lists, so they are read
 * again; the answer replaces the video wherever it is shown.
 */
export function useStudioActions() {
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: videoKeys.studio });
  const store = (updated: video.Video | undefined) => {
    if (updated?.summary) {
      const summary = updated.summary;
      patchVideoEverywhere(queryClient, summary.id, () => summary);
    }
    refresh();
    return updated;
  };
  return {
    /**
     * Publishes now for `visibility` (a video still processing goes live once it is ready).
     * A draft is private until someone says for whom, so the audience is always asked for.
     */
    publish: async (videoId: string, visibility: common.Visibility) =>
      store((await asAccount(() => videoClient().publishVideo({ videoId, visibility })))?.video),
    /** Back to a draft. */
    unpublish: async (videoId: string) =>
      store((await asAccount(() => videoClient().unpublishVideo({ videoId })))?.video),
    remove: async (videoId: string) => {
      const answer = await asAccount(() => videoClient().deleteVideo({ videoId }));
      if (!answer) return false;
      removeVideoEverywhere(queryClient, videoId);
      void queryClient.invalidateQueries({ queryKey: videoKeys.channels });
      refresh();
      return true;
    },
  };
}
