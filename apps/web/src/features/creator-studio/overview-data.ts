import { useQuery } from "@tanstack/react-query";
import { live, shorts, video } from "@tokuly/api";
import { liveKeys } from "@tokuly/core/live";
import { shortKeys } from "@tokuly/core/shorts";
import { videoKeys } from "@tokuly/core/video";
import { api } from "#/lib/api";

export const RECENT_PER_FORMAT = 12;
const page = { limit: RECENT_PER_FORMAT };

export function useOverviewWork(channelId: string) {
  const videos = useQuery({
    queryKey: [...videoKeys.studioVideos(channelId, video.VideoStatus.UNSPECIFIED), "overview"],
    queryFn: async () =>
      (await api().service(video.VideoService).listStudioVideos({ channelId, page })).videos,
  });
  const shortItems = useQuery({
    queryKey: [...shortKeys.mine(channelId, shorts.ShortStatus.UNSPECIFIED), "overview"],
    queryFn: async () =>
      (await api().service(shorts.ShortService).listMyShorts({ channelId, page })).shorts,
  });
  const streams = useQuery({
    queryKey: [...liveKeys.channelStreams(channelId, live.StreamStatus.UNSPECIFIED), "overview"],
    queryFn: async () =>
      (await api().service(live.LiveStreamService).listChannelStreams({ channelId, page })).streams,
  });
  return { videos, shortItems, streams };
}
